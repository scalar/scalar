import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { InjectionKey } from 'vue'

/** Identifies the standalone Operation block bus, which has no response-link router. */
export const STANDALONE_OPERATION_EVENT_BUS: InjectionKey<WorkspaceEventBus> = Symbol('standalone-operation-event-bus')
