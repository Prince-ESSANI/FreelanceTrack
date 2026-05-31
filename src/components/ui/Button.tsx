import React from 'react'
import { TouchableOpacity, Text, ActivityIndicator, ViewStyle } from 'react-native'

interface ButtonProps {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  icon?: React.ReactNode
  style?: ViewStyle
}

const VARIANTS = {
  primary:   { bg: '#1a2744', text: '#ffffff', border: '#1a2744' },
  secondary: { bg: '#f0f4ff', text: '#1a2744', border: '#c7d2fe' },
  danger:    { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
  ghost:     { bg: 'transparent', text: '#1a2744', border: 'transparent' },
}

const SIZES = {
  sm: { py: 8,  px: 14, font: 13, radius: 8  },
  md: { py: 12, px: 20, font: 15, radius: 10 },
  lg: { py: 16, px: 24, font: 16, radius: 12 },
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  icon,
  style,
}: ButtonProps) {
  const v = VARIANTS[variant]
  const s = SIZES[size]
  const opacity = disabled || loading ? 0.5 : 1

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[{
        backgroundColor: v.bg,
        borderColor: v.border,
        borderWidth: 1,
        borderRadius: s.radius,
        paddingVertical: s.py,
        paddingHorizontal: s.px,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        opacity,
      }, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.text} />
      ) : (
        <>
          {icon}
          <Text style={{ color: v.text, fontSize: s.font, fontWeight: '600' }}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  )
}
