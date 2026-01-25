import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  TouchableOpacityProps,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface SocialButtonProps extends TouchableOpacityProps {
  provider: 'google' | 'apple';
  title?: string;
}

const COLORS = {
  background: '#19332b',
  border: '#326755',
  text: '#ffffff',
};

const GoogleIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M23.52 12.29C23.52 11.43 23.4414 10.6973 23.3138 10H12V14.6536H18.5725C18.3275 16.1436 17.4338 17.5673 15.9338 18.57V21.7518H19.8338C22.1464 19.62 23.52 16.42 23.52 12.29Z"
      fill="#4285F4"
    />
    <Path
      d="M12.0001 24C15.2401 24 17.9651 22.935 19.9538 21.0982L16.0538 17.9164C15.0114 18.6341 13.6276 19.0091 12.0001 19.0091C8.83648 19.0091 6.13511 16.92 5.15465 13.98H1.12512V17.1123C3.15012 21.1445 7.32761 24 12.0001 24Z"
      fill="#34A853"
    />
    <Path
      d="M5.15456 13.98C4.90092 13.2355 4.76364 12.4364 4.76364 11.6182C4.76364 10.8 4.90092 10.0009 5.14365 9.25636V6.12408H1.11419C0.405096 7.78227 0.00012207 9.64364 0.00012207 11.6182C0.00012207 13.5927 0.405096 15.4541 1.1251 17.1123L5.15456 13.98Z"
      fill="#FBBC05"
    />
    <Path
      d="M12.0001 4.99091C14.2365 4.99091 15.8238 5.96182 16.6965 6.79091L20.0305 3.52364C17.9651 1.59 15.2401 0 12.0001 0C7.32761 0 3.15012 2.85545 1.12512 6.88773L5.15458 10.02C6.13511 7.08 8.83648 4.99091 12.0001 4.99091Z"
      fill="#EA4335"
    />
  </Svg>
);

const AppleIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor">
    <Path
      d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.1 1.66-2.54 6.2 1.34 7.72-.9 2.27-2.18 4.49-3.39 3.49ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z"
      fill="#FFFFFF"
    />
  </Svg>
);

export const SocialButton: React.FC<SocialButtonProps> = ({
  provider,
  title,
  style,
  ...props
}) => {
  const Icon = provider === 'google' ? GoogleIcon : AppleIcon;
  const defaultTitle = provider === 'google' ? 'Google' : 'Apple';

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      activeOpacity={0.7}
      {...props}
    >
      <View style={styles.iconContainer}>
        <Icon />
      </View>
      <Text style={styles.text}>{title || defaultTitle}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 48,
    gap: 8,
  },
  iconContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
});

export default SocialButton;
