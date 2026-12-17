import { defineCustomElement } from 'vue'

import ApiReference from '../components/ApiReferenceElement.vue'
import styles from '../style.css?inline'
import hostStyles from './host.css?inline'

/** This entry has no exports. Loading it registers the API reference with shadow-root styles. */
const ApiReferenceElement = defineCustomElement(ApiReference, {
  styles: [hostStyles, styles],
})

// Script tags may load the bundle more than once on an embedding page.
if (!customElements.get('scalar-api-reference')) {
  customElements.define('scalar-api-reference', ApiReferenceElement)
}
