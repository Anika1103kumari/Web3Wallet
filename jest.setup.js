/* eslint-env jest */
jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  return {
    GestureHandlerRootView: View,
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    ScrollView: View,
    FlatList: View,
    gestureHandlerRootHOC: C => C,
    Directions: {},
  };
});
