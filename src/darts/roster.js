// Fixed roster snapshot, 2026-11-29, https://www.dartsrankings.com/lastranking
// Seed data only. Do not use PDC positions to award HitPounds.
const world=`1 Luke Littler
2 Gian van Veen
3 Gerwyn Price
4 Luke Humphries
5 Jonny Clayton
6 Michael van Gerwen
7 Ross Smith
8 James Wade
9 Nathan Aspinall
10 Stephen Bunting
11 Wessel Nijman
12 Martin Schindler
13 Josh Rock
14 Ryan Searle
15 Danny Noppert
16 Chris Dobey
17 Kevin Doets
18 Gary Anderson
19 Luke Woodhouse
20 Jermaine Wattimena
21 Krzysztof Ratajski
22 Damon Heta
23 Dirk van Duijvenbode
24 Rob Cross
25 Cameron Menzies
26 Niels Zonneveld
27 Ryan Joyce
28 Andrew Gilding
29 William O'Connor
30 Niko Springer
31 Daryl Gurney
32 Joe Cullen
33 Dave Chisnall
34 Ricardo Pietreczko
35 Mike De Decker
36 Peter Wright
37 Michael Smith
38 Karel Sedláček
38 Justin Hood
40 Jeffrey de Graaf
41 Sebastian Białecki
42 Callan Rydz
43 Gabriel Clemens
44 Kim Huybrechts
45 James Hurrell
46 Ricky Evans
47 Brendan Dolan
48 Mickey Mansell
49 Madars Razma
50 Raymond van Barneveld
51 Scott Williams
52 Bradley Brooks
53 Mensur Suljović
54 Keane Barry
55 Connor Scutt
56 Alan Soutar
57 Richard Veenstra
58 Ritchie Edhouse
59 Ian White
60 Rob Owen
61 Maik Kuivenhoven
62 Cristo Reyes
63 Max Hopp
63 Dimitri Van den Bergh
65 Lukas Wenig
66 Nick Kenny
67 Cam Crabtree
68 Martin Lukeman
69 Tommy Morris
70 Ryan Meikle
71 Mario Vandenbogaerde
72 Wesley Plaisier
73 Beau Greaves
74 Tom Sykes
75 Thibault Tricole
76 Tom Bissell
77 Adam Lipscombe
78 Charlie Manby
79 Darryl Pilgrim
80 Cor Dekker
81 Christian Kist
82 Dominik Grüllich
83 Andy Boulton
84 Joe Hunt
85 Henry Coates
86 Jim Long
87 Darius Labanauskas
88 Oskar Lukasiak
89 Jimmy van Schie
90 Thomas Lovely
91 Alexander Merkx
92 Leon Weber
93 Viktor Tingström
94 Shane McGuirk
95 Marvin van Velzen
96 Owen Bates
97 Tavis Dudeney
98 Adam Gawlas
99 Jurjen van der Velde
100 Greg Ritchie
101 Jeffrey De Zwaan
102 Kai Gotthardt
103 Adam Paxton
104 David Sharp
105 Stephen Burton
106 Chris Landman
107 Mervyn King
108 Benjamin Pratnemer
109 Martijn Dragt
110 Dennie Olde Kalter
110 Adam Warner
112 Tyler Thorpe
112 Jeffrey Sparidaans
114 Tommy Lishman
115 Sietse Lap
116 Derek Coulson
116 Niall Culleton
118 Rusty-Jake Rodriguez
118 Stefan Bellmont
118 Adam Leek
118 Scott Waites
122 Steve Lennon
123 Carl Sneyd
123 Jack Tweddell
125 Arno Merk
126 Maximilian Czerwinski
127 Stephen Rosney
128 Rhys Griffin`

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
function player(name,rank=null){
  const polish=rank===null||name==='Krzysztof Ratajski'||name==='Sebastian Białecki'
  return {id:fold(name).replace(/\s+/g,'-'),name,rank,polish}
}
export const roster=world.split('\n').map(line=>{
  const [rank,...name]=line.split(' ')
  return player(name.join(' '),Number(rank))
}).concat(local.map(name=>player(name)))

export function findPlayers(query,poland){
  const terms=fold(query).split(/\s+/)
  return roster.filter(p=>(!poland||p.polish)&&terms.every(t=>fold(p.name).includes(t)))
}
