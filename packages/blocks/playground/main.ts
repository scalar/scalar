import '../src/style.css'
import './style.css'

import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'

import App from './App.vue'
import ApiReferenceLight from './pages/ApiReferenceLight.vue'
import AsyncApiCodeExamples from './pages/AsyncApiCodeExamples.vue'
import CodeExampleBlocks from './pages/CodeExampleBlocks.vue'
import OperationBlock from './pages/OperationBlock.vue'
import SchemaBlocks from './pages/SchemaBlocks.vue'
import SpecificationExtensionBlocks from './pages/SpecificationExtensionBlocks.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/asyncapi', component: AsyncApiCodeExamples },
    { path: '/', name: 'code-example-blocks', component: CodeExampleBlocks },
    { path: '/specification-extensions', name: 'specification-extensions', component: SpecificationExtensionBlocks },
    { path: '/operation', component: OperationBlock },
    { path: '/schemas', name: 'schema-blocks', component: SchemaBlocks },
    { path: '/api-reference-light', name: 'api-reference-light', component: ApiReferenceLight },
  ],
})

createApp(App).use(router).mount('#app')
