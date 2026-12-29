import React, { useEffect, useState } from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { parseNum } from '../../lib/calculators';
import { colors } from '../../lib/theme';

// Keeps the raw text while typing so "62." isn't collapsed to "62" before the decimal arrives.
export function NumberInput({ value, onChange, ...props }: Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText'> & {
  value: number; onChange: (n: number) => void;
}) {
  const [text, setText] = useState(value ? String(value) : '');
  useEffect(() => {
    if (parseNum(text) !== value) setText(value ? String(value) : '');
  }, [value]);
  return (
    <TextInput
      keyboardType="decimal-pad" selectTextOnFocus placeholder="0" placeholderTextColor={colors.text.muted}
      {...props} value={text}
      onChangeText={(t) => {
        const clean = t.replace(/[^0-9.,]/g, '');
        setText(clean);
        onChange(parseNum(clean));
      }}
    />
  );
}
