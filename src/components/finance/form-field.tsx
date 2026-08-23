import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

type FormFieldProps = {
  label: string;
  children: ReactNode;
  errorMessage?: string;
  helperText?: string;
};

export function FormField({ label, children, errorMessage, helperText }: FormFieldProps) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold">{label}</Text>
      {children}
      {helperText ? <Text className="text-muted-foreground text-sm">{helperText}</Text> : null}
      {errorMessage ? (
        <Text accessibilityLiveRegion="polite" className="text-destructive text-sm" role="alert">
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}
