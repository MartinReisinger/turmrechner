import { createApp } from 'vue'
import App from './App.vue'
import { installErrorReporting } from './platform/telemetry'
import './styles/base.css'
import './styles/themes.css'
const app = createApp(App)
installErrorReporting(app)
app.mount('#app')
