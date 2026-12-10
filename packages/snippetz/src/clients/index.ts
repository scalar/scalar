import type { Target } from '@scalar/types/snippetz'

import { angularHttpclient } from '@/plugins/angular/httpclient'
import { cLibcurl } from '@/plugins/c/libcurl'
import { clojureCljhttp } from '@/plugins/clojure/clj_http'
import { csharpHttpclient } from '@/plugins/csharp/httpclient'
import { csharpRestsharp } from '@/plugins/csharp/restsharp'
import { dartHttp } from '@/plugins/dart/http'
import { fsharpHttpclient } from '@/plugins/fsharp/httpclient'
import { goNative } from '@/plugins/go/native'
import { httpHttp11 } from '@/plugins/http/http11'
import { javaAsynchttp } from '@/plugins/java/asynchttp'
import { javaNethttp } from '@/plugins/java/nethttp'
import { javaOkhttp } from '@/plugins/java/okhttp'
import { javaUnirest } from '@/plugins/java/unirest'
import { jsAxios } from '@/plugins/js/axios'
import { jsFetch } from '@/plugins/js/fetch'
import { jsJquery } from '@/plugins/js/jquery'
import { jsOfetch } from '@/plugins/js/ofetch'
import { jsXhr } from '@/plugins/js/xhr'
import { juliaHttp } from '@/plugins/julia/http'
import { kotlinOkhttp } from '@/plugins/kotlin/okhttp'
import { nodeAxios } from '@/plugins/node/axios'
import { nodeFetch } from '@/plugins/node/fetch'
import { nodeOfetch } from '@/plugins/node/ofetch'
import { nodeUndici } from '@/plugins/node/undici'
import { objcNsurlsession } from '@/plugins/objc/nsurlsession'
import { ocamlCohttp } from '@/plugins/ocaml/cohttp'
import { phpCurl } from '@/plugins/php/curl'
import { phpGuzzle } from '@/plugins/php/guzzle'
import { phpLaravel } from '@/plugins/php/laravel'
import { powershellRestmethod } from '@/plugins/powershell/restmethod'
import { powershellWebrequest } from '@/plugins/powershell/webrequest'
import { pythonAiohttp } from '@/plugins/python/aiohttp'
import { pythonHttpxAsync, pythonHttpxSync } from '@/plugins/python/httpx'
import { pythonPython3 } from '@/plugins/python/python3'
import { pythonRequests } from '@/plugins/python/requests'
import { rHttr2 } from '@/plugins/r/httr2'
import { rubyNative } from '@/plugins/ruby/native'
import { rustReqwest } from '@/plugins/rust/reqwest'
import { shellCurl } from '@/plugins/shell/curl'
import { shellHttpie } from '@/plugins/shell/httpie'
import { shellWget } from '@/plugins/shell/wget'
import { swiftNsurlsession } from '@/plugins/swift/nsurlsession'

/**
 * All available clients
 */
export const clients = [
  {
    key: 'c',
    icon: 'programming-language-c',
    title: 'C',
    default: 'libcurl',
    clients: [cLibcurl],
  },
  {
    key: 'csharp',
    icon: 'programming-language-csharp',
    title: 'C#',
    default: 'restsharp',
    clients: [csharpHttpclient, csharpRestsharp],
  },
  {
    key: 'clojure',
    icon: 'programming-language-clojure',
    title: 'Clojure',
    default: 'clj_http',
    clients: [clojureCljhttp],
  },
  {
    key: 'dart',
    icon: 'programming-language-dart',
    title: 'Dart',
    default: 'http',
    clients: [dartHttp],
  },
  {
    key: 'fsharp',
    icon: 'programming-language-fsharp',
    title: 'F#',
    default: 'httpclient',
    clients: [fsharpHttpclient],
  },
  {
    key: 'go',
    icon: 'programming-language-go',
    title: 'Go',
    default: 'native',
    clients: [goNative],
  },
  {
    key: 'http',
    icon: 'programming-language-http',
    title: 'HTTP',
    default: 'http1.1',
    clients: [httpHttp11],
  },
  {
    key: 'java',
    icon: 'programming-language-java',
    title: 'Java',
    default: 'unirest',
    clients: [javaAsynchttp, javaNethttp, javaOkhttp, javaUnirest],
  },
  {
    key: 'js',
    icon: 'programming-language-javascript',
    title: 'JavaScript',
    default: 'fetch',
    clients: [jsFetch, jsAxios, jsOfetch, jsJquery, jsXhr],
  },
  {
    key: 'julia',
    icon: 'programming-language-julia',
    title: 'Julia',
    default: 'http',
    clients: [juliaHttp],
  },
  {
    key: 'kotlin',
    icon: 'programming-language-kotlin',
    title: 'Kotlin',
    default: 'okhttp',
    clients: [kotlinOkhttp],
  },
  {
    key: 'node',
    icon: 'programming-language-node',
    title: 'Node.js',
    default: 'fetch',
    clients: [nodeFetch, nodeAxios, nodeOfetch, nodeUndici],
  },
  {
    key: 'objc',
    icon: 'programming-language-objc',
    title: 'Objective-C',
    default: 'nsurlsession',
    clients: [objcNsurlsession],
  },
  {
    key: 'ocaml',
    icon: 'programming-language-ocaml',
    title: 'OCaml',
    default: 'cohttp',
    clients: [ocamlCohttp],
  },
  {
    key: 'php',
    icon: 'programming-language-php',
    title: 'PHP',
    default: 'curl',
    clients: [phpCurl, phpGuzzle, phpLaravel],
  },
  {
    key: 'powershell',
    icon: 'programming-language-powershell',
    title: 'PowerShell',
    default: 'webrequest',
    clients: [powershellWebrequest, powershellRestmethod],
  },
  {
    key: 'python',
    icon: 'programming-language-python',
    title: 'Python',
    default: 'python3',
    clients: [pythonPython3, pythonRequests, pythonAiohttp, pythonHttpxSync, pythonHttpxAsync],
  },
  {
    key: 'r',
    icon: 'programming-language-r',
    title: 'R',
    default: 'httr2',
    clients: [rHttr2],
  },
  {
    key: 'ruby',
    icon: 'programming-language-ruby',
    title: 'Ruby',
    default: 'native',
    clients: [rubyNative],
  },
  {
    key: 'rust',
    icon: 'programming-language-rust',
    title: 'Rust',
    default: 'reqwest',
    clients: [rustReqwest],
  },
  {
    key: 'shell',
    icon: 'programming-language-shell',
    title: 'Shell',
    default: 'curl',
    clients: [shellCurl, shellWget, shellHttpie],
  },
  {
    key: 'swift',
    icon: 'programming-language-swift',
    title: 'Swift',
    default: 'nsurlsession',
    clients: [swiftNsurlsession],
  },
  {
    key: 'angular',
    language: 'typescript',
    icon: 'programming-framework-angular',
    title: 'Angular',
    default: 'httpclient',
    clients: [angularHttpclient],
  },
] satisfies (Target & { icon: `programming-${string}` })[]
