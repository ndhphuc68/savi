import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Elevation, Radius, Spacing } from '@/constants/theme';
import { sqliteDb } from '@/db/client';
import { accountFormSchema } from '@/lib/validation/account-schema';

const DEFAULT_ACCOUNT_NAME = 'Tài khoản chính';
const DEFAULT_CURRENCY = 'VND';
const DATABASE_ERROR = 'Không thể lưu tài khoản. Vui lòng thử lại.';

type FormErrors = {
  balance?: string;
  date?: string;
  database?: string;
};

function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) &&
    date.getMonth() === Number(match[2]) - 1 &&
    date.getDate() === Number(match[3])
    ? date
    : null;
}

function createDefaultAccount(balance: number, openingBalanceDate: Date) {
  sqliteDb.withTransactionSync(() => {
    const existing = sqliteDb.getFirstSync<{ id: string }>('SELECT id FROM accounts LIMIT 1');
    if (existing) return;

    const now = new Date();
    sqliteDb.runSync(
      `INSERT INTO accounts
        (id, name, balance, opening_balance, opening_balance_date, currency, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        randomUUID(),
        DEFAULT_ACCOUNT_NAME,
        balance,
        balance,
        openingBalanceDate.getTime(),
        DEFAULT_CURRENCY,
        now.getTime(),
      ]
    );
  });
}

export default function Onboarding() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme === 'dark' ? 'dark' : 'light'];
  const [balance, setBalance] = useState('0');
  const [openingDate, setOpeningDate] = useState(() => formatDateInput(new Date()));
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    const parsedAccount = accountFormSchema.safeParse({
      name: DEFAULT_ACCOUNT_NAME,
      balance,
      currency: DEFAULT_CURRENCY,
    });
    const parsedDate = parseDateInput(openingDate);
    const nextErrors: FormErrors = {};

    if (!parsedAccount.success) {
      nextErrors.balance = parsedAccount.error.issues[0]?.message ?? 'Nhập số dư hợp lệ.';
    }
    if (!parsedDate) {
      nextErrors.date = 'Nhập ngày theo định dạng YYYY-MM-DD.';
    }
    if (!parsedAccount.success || !parsedDate) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      createDefaultAccount(parsedAccount.data.balance, parsedDate);
    } catch {
      // Do not surface raw SQLite errors: the entered values stay in state so
      // the user can safely retry without re-entering the form.
      setErrors({ database: DATABASE_ERROR });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>Lumen</Text>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              Bắt đầu theo dõi chi tiêu
            </Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              Thiết lập số dư hiện tại để các khoản thu chi sau này được tính chính xác.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Số dư hiện tại (VND)</Text>
            <TextInput
              accessibilityLabel="Số dư hiện tại bằng Việt Nam đồng"
              editable={!isSubmitting}
              keyboardType="numeric"
              onChangeText={setBalance}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              selectionColor={colors.primary}
              style={[styles.input, { borderColor: errors.balance ? colors.warning : colors.border, color: colors.text }]}
              value={balance}
            />
            {errors.balance ? <Text style={[styles.error, { color: colors.warning }]}>{errors.balance}</Text> : null}

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Ngày hiệu lực</Text>
            <TextInput
              accessibilityLabel="Ngày hiệu lực, theo định dạng năm-tháng-ngày"
              autoCapitalize="none"
              editable={!isSubmitting}
              keyboardType="numbers-and-punctuation"
              onChangeText={setOpeningDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textSecondary}
              selectionColor={colors.primary}
              style={[styles.input, { borderColor: errors.date ? colors.warning : colors.border, color: colors.text }]}
              value={openingDate}
            />
            {errors.date ? <Text style={[styles.error, { color: colors.warning }]}>{errors.date}</Text> : null}

            <View style={[styles.helper, { backgroundColor: colors.backgroundSelected }]}>
              <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                Các giao dịch trước ngày hiệu lực chỉ dùng để bổ sung lịch sử, không thay đổi số dư hiện tại.
              </Text>
            </View>

            {errors.database ? (
              <Text accessibilityLiveRegion="polite" style={[styles.error, { color: colors.warning }]}>
                {errors.database}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
              disabled={isSubmitting}
              onPress={submit}
              style={({ pressed }) => [
                styles.submit,
                { backgroundColor: colors.primary },
                pressed && !isSubmitting ? styles.submitPressed : null,
                isSubmitting ? styles.submitDisabled : null,
              ]}>
              {isSubmitting ? (
                <ActivityIndicator color={colors.primaryForeground} />
              ) : (
                <Text style={[styles.submitText, { color: colors.primaryForeground }]}>Hoàn tất</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.four,
    maxWidth: 560,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
    width: '100%',
  },
  header: {
    gap: Spacing.two,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  card: {
    ...Elevation.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.two,
    padding: Spacing.three,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: Spacing.one,
  },
  input: {
    borderRadius: Radius.md,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
  },
  helper: {
    borderRadius: Radius.sm,
    marginTop: Spacing.one,
    padding: Spacing.two,
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
  submit: {
    alignItems: 'center',
    borderRadius: Radius.md,
    justifyContent: 'center',
    marginTop: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
  },
  submitPressed: {
    opacity: 0.88,
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
