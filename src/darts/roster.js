// Fixed roster snapshot, 2026-11-29, https://www.dartsrankings.com/lastranking
// Seed data only. Do not use PDC positions to award HitPounds.
const world=`ENG 1 Luke Littler
NL 2 Gian van Veen
WLS 3 Gerwyn Price
ENG 4 Luke Humphries
WLS 5 Jonny Clayton
NL 6 Michael van Gerwen
ENG 7 Ross Smith
ENG 8 James Wade
ENG 9 Nathan Aspinall
ENG 10 Stephen Bunting
NL 11 Wessel Nijman
DE 12 Martin Schindler
NIR 13 Josh Rock
ENG 14 Ryan Searle
NL 15 Danny Noppert
ENG 16 Chris Dobey
NL 17 Kevin Doets
SCT 18 Gary Anderson
ENG 19 Luke Woodhouse
NL 20 Jermaine Wattimena
PL 21 Krzysztof Ratajski
AU 22 Damon Heta
NL 23 Dirk van Duijvenbode
ENG 24 Rob Cross
SCT 25 Cameron Menzies
NL 26 Niels Zonneveld
ENG 27 Ryan Joyce
ENG 28 Andrew Gilding
IE 29 William O'Connor
DE 30 Niko Springer
NIR 31 Daryl Gurney
ENG 32 Joe Cullen
ENG 33 Dave Chisnall
DE 34 Ricardo Pietreczko
BE 35 Mike De Decker
SCT 36 Peter Wright
ENG 37 Michael Smith
CZ 38 Karel Sedláček
ENG 38 Justin Hood
SE 40 Jeffrey de Graaf
PL 41 Sebastian Białecki
ENG 42 Callan Rydz
DE 43 Gabriel Clemens
BE 44 Kim Huybrechts
ENG 45 James Hurrell
ENG 46 Ricky Evans
NIR 47 Brendan Dolan
NIR 48 Mickey Mansell
LV 49 Madars Razma
NL 50 Raymond van Barneveld
ENG 51 Scott Williams
ENG 52 Bradley Brooks
AT 53 Mensur Suljović
IE 54 Keane Barry
ENG 55 Connor Scutt
SCT 56 Alan Soutar
NL 57 Richard Veenstra
ENG 58 Ritchie Edhouse
ENG 59 Ian White
WLS 60 Rob Owen
NL 61 Maik Kuivenhoven
ES 62 Cristo Reyes
DE 63 Max Hopp
BE 63 Dimitri Van den Bergh
DE 65 Lukas Wenig
WLS 66 Nick Kenny
ENG 67 Cam Crabtree
ENG 68 Martin Lukeman
ENG 69 Tommy Morris
ENG 70 Ryan Meikle
BE 71 Mario Vandenbogaerde
NL 72 Wesley Plaisier
ENG 73 Beau Greaves
ENG 74 Tom Sykes
FR 75 Thibault Tricole
ENG 76 Tom Bissell
ENG 77 Adam Lipscombe
ENG 78 Charlie Manby
ENG 79 Darryl Pilgrim
NO 80 Cor Dekker
NL 81 Christian Kist
DE 82 Dominik Grüllich
SCT 83 Andy Boulton
ENG 84 Joe Hunt
ENG 85 Henry Coates
CA 86 Jim Long
LT 87 Darius Labanauskas
SE 88 Oskar Lukasiak
NL 89 Jimmy van Schie
ENG 90 Thomas Lovely
NL 91 Alexander Merkx
DE 92 Leon Weber
SE 93 Viktor Tingström
IE 94 Shane McGuirk
NL 95 Marvin van Velzen
ENG 96 Owen Bates
ENG 97 Tavis Dudeney
CZ 98 Adam Gawlas
NL 99 Jurjen van der Velde
SCT 100 Greg Ritchie
NL 101 Jeffrey De Zwaan
DE 102 Kai Gotthardt
ENG 103 Adam Paxton
SCT 104 David Sharp
ENG 105 Stephen Burton
NL 106 Chris Landman
ENG 107 Mervyn King
SI 108 Benjamin Pratnemer
NL 109 Martijn Dragt
NL 110 Dennie Olde Kalter
ENG 110 Adam Warner
ENG 112 Tyler Thorpe
NL 112 Jeffrey Sparidaans
ENG 114 Tommy Lishman
NL 115 Sietse Lap
WLS 116 Derek Coulson
IE 116 Niall Culleton
AT 118 Rusty-Jake Rodriguez
CH 118 Stefan Bellmont
ENG 118 Adam Leek
ENG 118 Scott Waites
IE 122 Steve Lennon
ENG 123 Carl Sneyd
ENG 123 Jack Tweddell
DE 125 Arno Merk
DE 126 Maximilian Czerwinski
IE 127 Stephen Rosney
WLS 128 Rhys Griffin`

// https://laczynasdart.pl/players-championship-2026/
// https://laczynasdart.pl/o-mecz-od-awansu-kciuk-najlepszym-z-polakow-w-kwalifikacjach-et13/
const local=[
  'Tytus Kanik','Filip Bereza','Radek Szagański','Dawid Herberg',
  'Krzysztof Kciuk','Sebastian Steyer','Dawid Stępień','Mirosław Grudziecki',
  'Jakub Janaszkiewicz','Łukasz Wacławski','Paweł Styczyński','Damian Pałaszewski',
  'Michał Zieliński','Wojciech Bruliński','Mikołaj Kaczmarczyk','Patryk Redlin'
]

function fold(s){
  return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').replace(/['’]/g,'').trim()
}
function player(name,rank=null,country="PL"){
  const polish=country==="PL"
  return {id:fold(name).replace(/\s+/g,'-'),name,rank,polish,country}
}
export const roster=world.split('\n').map(line=>{
  const [country,rank,...name]=line.split(' ')
  return player(name.join(' '),Number(rank),country)
}).concat(local.map(name=>player(name)))

export function findPlayers(query,poland){
  const terms=fold(query).split(/\s+/)
  return roster.filter(p=>(!poland||p.polish)&&terms.every(t=>fold(p.name).includes(t)))
}
