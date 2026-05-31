import React, { useState } from 'react'
import { View, Text, TextInput, TextInputProps } from 'react-native'

interface InputProps extends TextInputProps {
  label?: string
  error?: string
  hint?: string
  required?: boolean
}

export function Input({ label, error, hint, required, style, ...props }: InputProps) {
  const [focused, setFocused] = useState(false)

  return (
    <View style={{ marginBottom: 16 }}>
      {label && (
        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 }}>
          {label}{required && <Text style={{ color: '#ef4444' }}> *</Text>}
        </Text>
      )}
      <TextInput
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor="#9ca3af"
        style={[{
          borderWidth: 1.5,
          borderColor: error ? '#ef4444' : focused ? '#1a2744' : '#e5e7eb',
          borderRadius: 10,
          paddingVertical: 12,
          paddingHorizontal: 14,
          fontSize: 15,
          color: '#111827',
          backgroundColor: '#fff',
        }, style]}
        {...props}
      />
      {error && <Text style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{error}</Text>}
      {hint && !error && <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{hint}</Text>}
    </View>
  )
}
