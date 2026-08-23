import { Platform, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { Colors, Radius, Spacing } from '@/constants/theme';

function OverviewPlaceholder() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme === 'dark' ? 'dark' : 'light'];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            Tổng quan
          </Text>
          <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Tài khoản của bạn đã sẵn sàng</Text>
            <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
              Số dư và hoạt động trong tháng sẽ xuất hiện ở đây.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const HomeScreen = Platform.OS === 'web' ? WebDbUnsupportedNotice : OverviewPlaceholder;

export default function IndexScreen() {
  return <HomeScreen />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    gap: Spacing.three,
    padding: Spacing.three,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.one,
    padding: Spacing.three,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 23,
  },
  cardDescription: {
    fontSize: 16,
    lineHeight: 24,
  },
});
