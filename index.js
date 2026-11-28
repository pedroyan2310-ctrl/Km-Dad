import { registerRootComponent } from 'expo';

// Precisa ser importado ANTES de tudo: registra a tarefa de GPS em segundo
// plano no escopo global do JavaScript. Sem isso, o Android não conseguiria
// "acordar" o app só para processar localização quando ele estiver fechado.
import './src/tasks/locationTask';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
