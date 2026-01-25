module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './',
            '@/constants': './constants',
            '@/src': './src',
            '@/types': './src/types',
            '@/services': './src/services',
            '@/stores': './src/stores',
            '@/config': './src/config',
          },
        },
      ],
      'react-native-reanimated/plugin'
    ],
  };
};