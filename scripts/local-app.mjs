import {localStore} from './local-store.mjs'
import worker from '../dist/server/index.js'

// Only the local launcher decides the role. Client-supplied identity is ignored.
export function localApp(directory, {customer=false,apiKey='',model=''}={}) {
  const env=localStore(directory)
  if (apiKey) {
    env.OPENAI_API_KEY=apiKey
    env.OPENAI_MODEL=model
  }
  return {
    close:env.close,
    async fetch(request) {
      const headers=new Headers(request.headers)
      headers.set('oai-authenticated-user-id', customer?'local-customer':'local-owner')
      headers.set('oai-authenticated-user-email', customer?'client@localhost.invalid':env.ADMIN_EMAIL)
      return worker.fetch(new Request(request,{headers}),env)
    }
  }
}
