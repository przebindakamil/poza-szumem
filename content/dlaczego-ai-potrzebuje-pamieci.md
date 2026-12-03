---
title: "Dlaczego sztuczna inteligencja potrzebuje tak dużo pamięci"
excerpt: "Dwa identyczne modele mogą odpowiadać w różnym tempie. Czasem decyduje nie liczba obliczeń, ale ilość danych, które trzeba do nich dostarczyć."
date: "2026-12-04"
category: "ai"
author: "Poza Szumem"
keywords: [modele językowe, GPU, pamięć, KV cache, FlashAttention]
sources:
  - title: "Tri Dao i in., FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness"
    url: "https://arxiv.org/abs/2205.14135"
  - title: "Woosuk Kwon i in., Efficient Memory Management for Large Language Model Serving with PagedAttention"
    url: "https://arxiv.org/abs/2309.06180"
---

Odpowiedź na ekranie przyrasta po kawałku. Pierwsze słowa pojawiają się po chwili, następne można już niemal czytać w rytmie ich wyświetlania. W oknie czatu wszystko wygląda jak nieprzerwany ciąg pisania, ale po drugiej stronie ekranu początek i dalszy ciąg to dwie różne prace. Najpierw model przetwarza otrzymany tekst. Potem układa odpowiedź krok po kroku, za każdym razem powracając do tego, co już przeczytał i napisał. W tej drugiej pracy bardzo łatwo przeoczyć najdroższy ruch: przeniesienie właściwych danych we właściwe miejsce.

Rozmiar nowego modelu najczęściej opisuje się liczbą parametrów. To przydatny punkt wyjścia. Parametry można traktować jak liczby zapisane podczas treningu, które później współdecydują o każdym wyniku. Trzeba je gdzieś przechować. Gdyby każdy parametr siedmiomiliardowego modelu zapisać na dwóch bajtach, same liczby zajęłyby czternaście miliardów bajtów. W praktyce rozmiar zależy od sposobu zapisu, a cała aplikacja potrzebuje także miejsca na inne dane. To dlatego informacja, że wagi mieszczą się na karcie, jeszcze nie odpowiada na pytanie, jak długą rozmowę karta obsłuży ani ilu ludziom odpowie naraz.

## Co zostaje z poprzedniego zdania

Weźmy fragment zaczynający się od „Na końcu stołu leżał klucz”. W następnym zdaniu pojawia się „schował go do kieszeni”. Model musi jakoś powiązać „go” z wcześniejszym tekstem. Mechanizm uwagi, będący częścią transformera, pozwala bieżącej pozycji skorzystać z informacji zapisanej dla wcześniejszych pozycji. Nie działa jak wyszukiwarka przeszukująca zbiór gotowych odpowiedzi. Porównuje wewnętrzne reprezentacje fragmentów i na tej podstawie ustala, z których sygnałów skorzystać przy dalszych obliczeniach.

Przy generowaniu kolejnego fragmentu odtwarzanie wszystkich wcześniejszych reprezentacji od zera byłoby marnotrawstwem. Dlatego serwer zwykle zachowuje część pośrednich wyników z wcześniejszych pozycji. W dokumentacji modeli nazywa się je kluczami i wartościami, a miejsce ich przechowywania to pamięć podręczna KV. „Klucz” w tej nazwie nie jest słowem z naszego zdania ani regułą gramatyczną. To wektor liczb pomocny w ustaleniu, którym wcześniejszym informacjom nadać wagę. „Wartość” to drugi wektor, który wnosi informację do wyniku. W praktyce takich par jest znacznie więcej, bo mechanizm powtarza się w wielu warstwach modelu.

Wagi mogą pozostać wspólne dla wielu użytkowników. Zapis pośredni na ogół zależy od konkretnego tekstu. Gdy dwa zapytania mają różne początki, powstają różne dane, które trzeba zachować do czasu zakończenia odpowiedzi. Gdy użytkownicy korzystają z identycznego nagłówka lub wspólnego początku, niektóre systemy potrafią wykorzystać część zapisu ponownie. Nadal muszą jednak obsłużyć moment, w którym ich teksty się rozchodzą. To jeden z powodów, dla których pojemność serwera zależy zarówno od wielkości modelu, jak i od liczby aktywnych rozmów oraz ich długości.

Dobrze widać to przy porównaniu wklejenia krótkiego pytania z wklejeniem całej instrukcji obsługi. Za każdym razem może odpowiedzieć ten sam model. Jednak w drugim przypadku materiał, do którego model może się odwołać, jest dłuższy, więc zwykle trzeba zapisać więcej pośrednich danych. W zwykłej pełnej uwadze podczas kolejnych kroków generowania model odczytuje dane z poprzednich pozycji. Nie oznacza to, że każda architektura czyta w ten sposób całą historię bez ograniczeń; część modeli stosuje okna uwagi lub inne rozwiązania. Długość tekstu, którą aplikacja pozwala wkleić, nie jest też miarą tego, ile istotnych szczegółów odpowiedź wykorzysta niezawodnie.

## Czekanie na liczby

Procesor graficzny dysponuje większą pamięcią poza jednostkami obliczeniowymi oraz mniejszą, szybszą pamięcią bliżej nich. Najszybsza przestrzeń nie pomieści wszystkiego, nad czym układ pracuje. Jeśli program przenosi duże pośrednie wyniki tam i z powrotem, szybkość arytmetyki ma ograniczone znaczenie. Jednostki zdolne wykonać mnóstwo działań w krótkim czasie nie zrobią tego, dopóki nie dotrą dane potrzebne do następnego kroku.

Na tym spostrzeżeniu opiera się FlashAttention, metoda opisana przez Tri Dao i współautorów. Zamiast zapisywać całą wielką tablicę pośrednią w większej pamięci karty, oblicza uwagę porcjami. Przechowuje małe bloki blisko jednostek obliczeniowych i podczas przechodzenia przez kolejne części zachowuje to, co jest konieczne, by złożyć prawidłowy wynik. W pierwotnej pracy celem była pełna uwaga bez zastępowania jej przybliżeniem. Zmiana dotyczyła organizacji obliczenia i liczby odczytów oraz zapisów. To ważne rozróżnienie: można wykonać zasadniczo to samo zadanie szybciej, jeśli zmniejszy się ruch danych, nawet gdy z grafu działań nie znikają wszystkie dotychczasowe operacje.

Inny problem widać dopiero w tłumie równoczesnych zapytań. W chwili, w której serwer przyjmuje rozmowę, często nie wie, jak długa okaże się odpowiedź. Gdyby rezerwował zawczasu obszerny, ciągły kawałek pamięci na każdy przypadek, część miejsca pozostawałaby bezczynna. Autorzy PagedAttention zaproponowali podział zapisu KV na bloki przydzielane w miarę potrzeby. Kolejne bloki jednej odpowiedzi nie muszą leżeć obok siebie w fizycznej pamięci. Serwer wie, pod jakimi adresami je trzyma, a po zakończeniu rozmowy może oddać zwolnione części innym zapytaniom. Ten zabieg nie zmniejsza liczby parametrów modelu ani nie zmienia znaczenia jego odpowiedzi; pozwala lepiej wykorzystać miejsce, które już jest dostępne.

Rozwiązania te odpowiadają na różne pytania. FlashAttention ogranicza część podróży danych potrzebnych do obliczenia uwagi. PagedAttention dotyczy tego, jak przydzielić i odzyskiwać przestrzeń na wyniki pośrednie wielu odpowiedzi. Obydwa pokazują, dlaczego samo porównanie maksymalnej mocy obliczeniowej kart bywa mylące. W jednym zadaniu wąskim gardłem będzie prędkość przenoszenia danych, w drugim miejsce dostępne dla równoczesnych rozmów, a w jeszcze innym rzeczywiście liczba działań, które układ musi wykonać.

Tak samo krótka odpowiedź udzielona wielu osobom naraz może wymagać innej strategii niż długi tekst dla jednej osoby. Jeśli kilka rozmów wykonuje swój krok razem, serwer ma szansę wykorzystać ten sam odczyt wag do pracy nad więcej niż jednym kolejnym fragmentem. Zyskuje na wydajności, ale intensywniejsze grupowanie może oznaczać, że pojedyncza rozmowa dłużej poczeka na swoją kolej. Dla usługi, która ma reagować płynnie, liczą się więc dwa różne wyniki: ile odpowiedzi da się obsłużyć w danym czasie i jak długo czeka konkretny człowiek. Dobry wynik pierwszego nie gwarantuje dobrego wyniku drugiego. W praktyce sposób przydziału pamięci, kolejność obliczeń i to, ile osób właśnie coś wysłało, potrafią być równie odczuwalne jak wybór samego modelu.

Dlatego dwie rozmowy z tym samym modelem mogą sprawiać wrażenie, jakby obsługiwały je różne maszyny. Kilka zdań wpisanych od ręki i długi dokument z prośbą o analizę mają wspólny interfejs, lecz stawiają serwerowi inne wymagania. Na ekranie widać migający kursor. Za tym kursorem jest konkretna praca: przenieść potrzebne liczby, zachować te, które przydadzą się w następnym kroku, i nie zajmować nimi miejsca dłużej, niż trzeba.
