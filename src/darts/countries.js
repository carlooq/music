export const countries={
  PL:'Polska',ENG:'Anglia',SCT:'Szkocja',WLS:'Walia',NIR:'Irlandia Północna',
  NL:'Holandia',IE:'Irlandia',DE:'Niemcy',BE:'Belgia',AU:'Australia',AT:'Austria',
  SE:'Szwecja',CZ:'Czechy',FR:'Francja',ES:'Hiszpania',LT:'Litwa',LV:'Łotwa',
  NO:'Norwegia',CA:'Kanada',SI:'Słowenia',CH:'Szwajcaria',PT:'Portugalia',IT:'Włochy',
  US:'USA',DK:'Dania',FI:'Finlandia',HU:'Węgry',SK:'Słowacja',UA:'Ukraina',NZ:'Nowa Zelandia',JP:'Japonia'
}
export function flag(code){
  if(['ENG','SCT','WLS'].includes(code))
    return '🏴'+Array.from('gb'+code.toLowerCase(),c=>String.fromCodePoint(0xe0000+c.charCodeAt(0))).join('')+'\u{e007f}'
  if(code==='NIR')return '🇬🇧 NIR'
  return Object.hasOwn(countries,code)?Array.from(code,c=>String.fromCodePoint(127397+c.charCodeAt(0))).join(''):''
}
export const named=p=>[flag(p.country),p.name].filter(Boolean).join(' ')
