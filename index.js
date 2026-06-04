import 'react-native-get-random-values';
import './src/config/env/index';
import {Buffer} from '@craftzdog/react-native-buffer';
global.Buffer = Buffer;

/**
 * @format
 */
import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
