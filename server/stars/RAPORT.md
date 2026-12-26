# Konstelacje – raport testów 20 plansz

Wszystkie 20 plansz ma dokładnie jedno rozwiązanie. Solver logiczny doszedł do każdego rozwiązania bez zgadywania. Każdy układ ma spójne regiony i jest inny. Raport nie zdradza położenia gwiazdek.

## Jak czytać wyniki

Liczby pokazują kroki dedukcji. Jeden krok może wyeliminować wiele pól. Zero oznacza, że w danym przebiegu nie użyto tej techniki.

- **Jedyne pole** – położenie gwiazdki wynika z jedynego wolnego miejsca w wierszu, kolumnie lub regionie. Solver wyklucza zajęty wiersz, kolumnę, region i pola stykające się po skosie.
- **Blokada** – gdy wszystkie opcje jednego obszaru leżą w drugim, pozostałe pola drugiego odpadają.
- **Wspólne** – każda możliwa pozycja gwiazdki w jednym obszarze wyklucza to samo pole.
- **Pary** i **Trójki** – solver porównuje zgodne pozycje w dwóch lub trzech odrębnych wierszach, kolumnach albo regionach. Usuwa tylko pola wykluczone przez każdą taką kombinację.

| Nr | Siatka | Poziom | Rozwiązania | Jedyne pole | Blokada | Wspólne | Pary | Trójki |
|---:|:---:|:---|---:|---:|---:|---:|---:|---:|
| 1 | 6 × 6 | Łatwy | 1 | 6 | 2 | 0 | 0 | 0 |
| 2 | 6 × 6 | Łatwy | 1 | 6 | 1 | 0 | 0 | 0 |
| 3 | 6 × 6 | Łatwy | 1 | 6 | 0 | 0 | 0 | 0 |
| 4 | 6 × 6 | Łatwy | 1 | 6 | 4 | 0 | 0 | 0 |
| 5 | 6 × 6 | Łatwy | 1 | 6 | 0 | 0 | 0 | 0 |
| 6 | 8 × 8 | Średni | 1 | 8 | 6 | 2 | 0 | 0 |
| 7 | 8 × 8 | Średni | 1 | 8 | 5 | 2 | 0 | 0 |
| 8 | 8 × 8 | Średni | 1 | 8 | 3 | 1 | 0 | 0 |
| 9 | 8 × 8 | Średni | 1 | 8 | 6 | 4 | 0 | 0 |
| 10 | 8 × 8 | Średni | 1 | 8 | 6 | 6 | 0 | 0 |
| 11 | 10 × 10 | Trudny | 1 | 10 | 5 | 4 | 4 | 0 |
| 12 | 10 × 10 | Trudny | 1 | 10 | 2 | 1 | 2 | 0 |
| 13 | 10 × 10 | Trudny | 1 | 10 | 4 | 5 | 1 | 0 |
| 14 | 10 × 10 | Trudny | 1 | 10 | 5 | 5 | 1 | 0 |
| 15 | 10 × 10 | Trudny | 1 | 10 | 4 | 2 | 2 | 0 |
| 16 | 12 × 12 | Ekspert | 1 | 12 | 1 | 4 | 4 | 1 |
| 17 | 12 × 12 | Ekspert | 1 | 12 | 3 | 3 | 6 | 3 |
| 18 | 12 × 12 | Ekspert | 1 | 12 | 3 | 5 | 2 | 4 |
| 19 | 12 × 12 | Ekspert | 1 | 12 | 3 | 7 | 11 | 5 |
| 20 | 12 × 12 | Ekspert | 1 | 12 | 4 | 7 | 5 | 6 |

## Metoda

Pierwszy test wylicza wszystkie dopuszczalne rozwiązania. Drugi rozpoczyna od pustej planszy, bez dostępu do klucza odpowiedzi. Stosuje kolejno najprostsze dostępne reguły, nigdy nie wycofuje ruchu. Oba testy wskazały identyczne rozmieszczenie gwiazdek. Dla każdej planszy od 6 do 20 ograniczenie solvera do technik poprzedniego poziomu zatrzymało dedukcję przed końcem. Poziom mierzy złożoność w ramach tego zestawu reguł.

Testy można powtórzyć w katalogu projektu poleceniem `node --test server/stars/*.test.js`.
