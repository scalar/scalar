import 'fake-indexeddb/auto'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { type WorkspaceStore, createWorkspaceStore } from '@/client'
import { createWorkspaceStorePersistence, generateWorkspaceUid } from '@/persistence'
import type { WorkspacePlugin } from '@/workspace-plugin'

import { persistencePlugin } from './persistence'

const DEBOUNCE_DELAY = 20

const openTabs: WorkspacePlugin[] = []

/** Loads a persisted workspace the way a browser tab does. */
const openTab = async (workspaceUid: string): Promise<{ store: WorkspaceStore; plugin: WorkspacePlugin }> => {
  const persistence = await createWorkspaceStorePersistence()
  const plugin = await persistencePlugin({
    workspaceId: workspaceUid,
    debounceDelay: DEBOUNCE_DELAY,
    onDocumentSavedInOtherTab: (documentName, document) => store.syncSavedDocument(documentName, document),
  })
  const store = createWorkspaceStore({ plugins: [plugin] })
  store.loadWorkspace((await persistence.workspace.getItem(workspaceUid))!.workspace)
  openTabs.push(plugin)
  return { store, plugin }
}

const persistWorkspace = async (): Promise<string> => {
  const store = createWorkspaceStore()
  await store.addDocument({
    name: 'api',
    document: { openapi: '3.1.0', info: { title: 'Title', version: '1.0.0', description: 'Description' } },
  })
  const workspaceUid = generateWorkspaceUid()
  const persistence = await createWorkspaceStorePersistence()
  await persistence.workspace.setItem(
    { workspaceUid, slug: workspaceUid },
    { name: 'Test', workspace: store.exportWorkspace() },
  )
  return workspaceUid
}

const getInfo = (store: WorkspaceStore) => store.workspace.documents['api']!.info!

const getPersisted = async (workspaceUid: string) => {
  const persistence = await createWorkspaceStorePersistence()
  return (await persistence.workspace.getItem(workspaceUid))!.workspace
}

/** Long enough for a message to arrive and for every debounced write that follows it. */
const settle = () => new Promise((resolve) => setTimeout(resolve, DEBOUNCE_DELAY * 10))

describe('persistence-plugin with multiple tabs', () => {
  afterEach(() => {
    openTabs.splice(0).forEach((plugin) => plugin.dispose?.())
    vi.restoreAllMocks()
  })

  it('keeps what another tab saved when an older tab saves later', async () => {
    const workspaceUid = await persistWorkspace()
    const { store: olderTab } = await openTab(workspaceUid)
    const { store: otherTab } = await openTab(workspaceUid)

    getInfo(otherTab).title = 'Changed in the other tab'
    await otherTab.saveDocument('api')
    await settle()

    getInfo(olderTab).description = 'Changed in the older tab'
    await olderTab.saveDocument('api')
    await settle()

    const expected = { title: 'Changed in the other tab', description: 'Changed in the older tab' }
    const persisted = await getPersisted(workspaceUid)
    expect(persisted.documents['api']!.info).toMatchObject(expected)
    expect(persisted.originalDocuments['api']!.info).toMatchObject(expected)
    expect(getInfo(otherTab)).toMatchObject(expected)
  })

  it('keeps unsaved edits when another tab saves', async () => {
    const workspaceUid = await persistWorkspace()
    const { store: olderTab } = await openTab(workspaceUid)
    const { store: otherTab } = await openTab(workspaceUid)

    getInfo(olderTab).description = 'Not saved'
    getInfo(otherTab).title = 'Saved'
    await otherTab.saveDocument('api')
    await settle()

    expect(getInfo(olderTab)).toMatchObject({ title: 'Saved', description: 'Not saved' })
    const persisted = await getPersisted(workspaceUid)
    expect(persisted.documents['api']!.info).toMatchObject({ title: 'Saved', description: 'Not saved' })
    expect(persisted.originalDocuments['api']!.info).toMatchObject({ title: 'Saved', description: 'Description' })
  })

  it('does not write or announce a version that came from another tab', async () => {
    const workspaceUid = await persistWorkspace()
    const { store: olderTab } = await openTab(workspaceUid)
    const { store: otherTab } = await openTab(workspaceUid)
    const postMessage = vi.spyOn(BroadcastChannel.prototype, 'postMessage')

    getInfo(otherTab).title = 'Saved'
    await otherTab.saveDocument('api')
    getInfo(otherTab).description = 'Edited right after saving'
    await settle()

    expect(getInfo(olderTab).title).toBe('Saved')
    expect(postMessage).toHaveBeenCalledTimes(1)
    const persisted = await getPersisted(workspaceUid)
    expect(persisted.documents['api']!.info!.description).toBe('Edited right after saving')
  })

  it('does not sync other workspaces, deleted documents, or disposed tabs', async () => {
    const workspaceUid = await persistWorkspace()
    const { store: tab } = await openTab(workspaceUid)
    const { store: otherWorkspace } = await openTab(await persistWorkspace())
    const { store: disposed, plugin } = await openTab(workspaceUid)
    const { store: reader } = await openTab(workspaceUid)
    plugin.dispose?.()

    getInfo(tab).title = 'Saved'
    await tab.saveDocument('api')
    await settle()
    expect(getInfo(reader).title).toBe('Saved')
    expect(getInfo(otherWorkspace).title).toBe('Title')
    expect(getInfo(disposed).title).toBe('Title')
    expect(await disposed.saveDocument('api')).toBe(true)

    tab.deleteDocument('api')
    await settle()
    expect(getInfo(reader).title).toBe('Saved')
  })
})
