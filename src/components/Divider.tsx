import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';

interface DividerProps extends ViewProps {
  children?: React.ReactNode;
  color?: string;
}

const COLORS = {
  border: '#326755',
  background: '#10221c',
  text: '#92c9b7',
};

export const Divider: React.FC<DividerProps> = ({
  children,
  color = COLORS.border,
  style,
  ...props
}) => {
  if (children) {
    return (
      <View style={[styles.container, style]} {...props}>
        <View style={[styles.line, { backgroundColor: color }]} />
        <View style={styles.textContainer}>{children}</View>
        <View style={[styles.line, { backgroundColor: color }]} />
      </View>
    );
  }

  return (
    <View style={[styles.simpleLine, { backgroundColor: color }, style]} {...props} />
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  line: {
    flex: 1,
    height: 1,
  },
  simpleLine: {
    width: '100%',
    height: 1,
  },
  textContainer: {
    paddingHorizontal: 16,
    backgroundColor: COLORS.background,
  },
});

export default Divider;
