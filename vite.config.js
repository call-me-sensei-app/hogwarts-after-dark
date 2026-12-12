import {readFileSync} from 'node:fs'
const license=readFileSync(new URL('./THREE-LICENSE.txt',import.meta.url),'utf8')
export default {
  worker:{format:'es'},
  esbuild:{legalComments:'inline'},
  build:{
    target:'es2022',
    modulePreload:{polyfill:false},
    rollupOptions:{output:{banner:'/*!\n'+license+'\n*/'}}
  }
}
