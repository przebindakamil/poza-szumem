---
title: "Jak komputer nauczył się grać sam ze sobą"
excerpt: "AlphaGo Zero nie zaczynał od partii mistrzów. Miał reguły gry, mógł rozegrać własne partie i wiedział, kto wygrał. Najciekawsze jest to, skąd brały się coraz lepsze ruchy, skoro na początku nie miał mu ich kto pokazać."
date: "2026-12-18"
category: "ai"
author: "Poza Szumem"
keywords: ["AlphaGo Zero", "go", "uczenie ze wzmocnieniem", "samogra", "przeszukiwanie drzewa"]
sources:
  - title: "David Silver i in. — Mastering the game of Go without human knowledge"
    url: "https://www.nature.com/articles/nature24270"
  - title: "Google DeepMind — AlphaGo Zero: Starting from scratch"
    url: "https://deepmind.google/blog/alphago-zero-starting-from-scratch/"
  - title: "David Silver i in. — A general reinforcement learning algorithm that masters chess, shogi, and Go through self-play"
    url: "https://pubmed.ncbi.nlm.nih.gov/30523106/"
---

Go można zacząć od położenia jednego kamienia na pustej planszy. Sam ruch jest prosty; trudniej powiedzieć, co da po kilkudziesięciu kolejnych ruchach. Kamień, który teraz wygląda na nic nieznaczący, może później zamknąć przeciwnikowi drogę albo okazać się zbędny. Reguły wystarczą, by stwierdzić, czy ruch jest dozwolony. Nie dają jednak krótkiej odpowiedzi na pytanie, czy jest dobry. Człowiek może zacząć od cudzych partii i objaśnień. W 2017 roku autorzy programu AlphaGo Zero opisali inny początek: bez zbioru partii mistrzów i bez podpowiedzi, które ruchy wybierają ludzie.

Pojawia się pozorny paradoks. Jeśli obie strony grają słabo, to czego jedna ma się nauczyć od drugiej? Gdyby program zapisywał tylko przypadkowe ruchy wygrywającej strony i próbował je kopiować, rzeczywiście trudno byłoby odróżnić dobrą decyzję od szczęśliwego przypadku. Kamień mógł znaleźć się we właściwym miejscu bez związku z wygraną. W AlphaGo Zero pomiędzy surową podpowiedzią modelu a ruchem wykonanym na planszy jest jednak jeszcze etap, na którym program sprawdza następstwa kilku możliwych decyzji. Właśnie tam pojawia się materiał do nauki lepszy niż pierwsza odpowiedź modelu.

## Lekcja z własnej partii

Sieć neuronowa dostaje pozycję z historią potrzebną do jej interpretacji i podaje dwie informacje. Pierwsza to rozkład prawdopodobieństw ruchów: gdzie jej zdaniem dobrze byłoby zacząć szukać. Druga to ocena szans strony, która jest na ruchu. Na początku obie podpowiedzi wynikają z sieci, której parametry ustawiono losowo. Nie trzeba uważać ich za trafne. Mają pomóc rozdzielić ograniczony czas na rozważanie możliwych ruchów, a później zostaną poprawione dzięki wynikom gry.

Program prowadzi poszukiwanie po drzewie pozycji. Każda gałąź przedstawia kolejny ruch i pozycję, do której on prowadzi. Poszukiwanie wraca do części gałęzi wiele razy, zagląda też do innych, których jeszcze dobrze nie zbadało. Kiedy trafia na nową pozycję, korzysta z oceny sieci; nie musi odgrywać każdej hipotetycznej partii aż do ostatniego kamienia. Po serii takich prób ma rozkład mówiący, jak często odwiedzał poszczególne ruchy na początku drzewa. Ten rozkład może wyglądać inaczej niż pierwsza podpowiedź: ruch zrazu obiecujący mógł stracić na wartości po uwzględnieniu odpowiedzi przeciwnika.

Osobno od rozważania wariantów toczy się partia programu z samym sobą. Program wykonuje ruchy, zmienia stronę i kontynuuje aż do zakończenia. Zapisuje pozycje, rozkłady odwiedzin z poszukiwania i końcowy wynik. Rozkład mówi sieci, jakie ruchy uznało za warte uwagi dokładniejsze sprawdzenie tej pozycji. Końcowy wynik daje wskazówkę, jak ostatecznie skończyła się partia dla strony będącej w tamtej pozycji na ruchu. Nie mówi, że każdy jej ruch był dobry. Dopiero wiele takich przykładów pozwala sieci poprawiać podpowiedzi, z których skorzysta kolejne poszukiwanie.

Ważne jest rozróżnienie między tym, co się stało, a tym, co rozważano. Jeśli program analizował ruch przy brzegu, ale ostatecznie wybrał środek, nie wie, czy tamta druga partia skończyłaby się zwycięstwem. Zapis wyniku dotyczy rozegranej drogi. Zapis poszukiwania jest natomiast śladem oceny kilku dróg, także tych odłożonych na bok. Program nie dostaje więc idealnego szkolnego klucza odpowiedzi dla każdego punktu planszy. Łączy tanią, niedoskonałą wskazówkę z droższym sprawdzianem, którego wynik zna dopiero na końcu.

Można też wyobrazić sobie, co by się stało, gdyby podczas gry zawsze wybierał pierwszy ruch podsunięty przez sieć. Duża część kolejnych partii powtarzałaby znane pozycje i trudno byłoby odkrywać alternatywy. W opisanym algorytmie treningowym jest miejsce na badanie mniej obiecujących możliwości: pomaga w tym sposób wyboru gałęzi oraz losowość dodana w trakcie treningu. Nie gwarantuje to, że każda porażka czegoś ważnego nauczy. Pozwala jednak uzyskać przykłady, których program nie zebrałby, gdyby wciąż podążał za swoim pierwszym pomysłem.

W grze przeciwko tej samej wersji programu jedna strona wciąż może wygrać, a druga przegrać. Sam odsetek zwycięstw czarnych czy białych nie mówi więc, czy w porównaniu z wczorajszą wersją program staje się silniejszy. Istotna jest jakość ruchów podsuwanych przez poszukiwanie i sprawdzian przeciwko innemu graczowi. Autorzy ocenili jedną z wersji AlphaGo Zero także w meczu z wcześniejszym programem AlphaGo, tym, który pokonał Lee Sedola. Wynik wyniósł 100:0 dla Zero. To wynik spotkania dwóch programów w warunkach tej pracy, a nie wynik stu nowych partii przeciwko Lee Sedolowi. Wcześniejszy AlphaGo korzystał zarówno z partii ludzi, jak i z partii rozgrywanych samodzielnie. Wersja Zero nie wynalazła zatem samej gry przeciwko sobie. Pokazała, że w tym zadaniu można zrezygnować z pierwszego z tych źródeł i nadal uzyskać lepszego zawodnika.

## Ile znaczy „od zera”

Brak ludzkich partii nie oznacza braku ludzkiej pracy. Ktoś wybrał sposób zapisu pozycji, zaprojektował sieć i algorytm przeszukiwania, określił reguły i zapewnił sprzęt do rozegrania wielu partii. Program mógł też bez wieloznaczności ustalić wynik każdej zakończonej gry. To niezwykle wygodne warunki do uczenia. W wielu zadaniach spoza planszy próba może być kosztowna, wynik przychodzi po długim czasie, a różni ludzie niekoniecznie zgodzą się, co miałoby liczyć się jako wygrana. Nie wystarczy wtedy kazać modelowi powtarzać zadania i oczekiwać, że powstanie równie dobry sygnał do nauki.

W późniejszej pracy zespół przedstawił AlphaZero, który zastosował pokrewną metodę także w szachach i shogi. Każda z tych gier dostarczała własnych reguł i sposobu rozstrzygnięcia wyniku. Nie oznaczało to, że jedna sieć wyszkolona w go znała już szachy. Ogólna była metoda, którą można było ponownie uruchomić dla innej gry, nie wiedza przeniesiona gotowa z jednej planszy na drugą.

W całej historii najbardziej intrygujące jest więc nie to, że komputer znalazł przeciwnika w samym sobie. To akurat proste do zorganizowania. Trudniejsze było urządzenie nauki tak, by po zakończeniu partii został ślad bogatszy niż lista wykonanych ruchów: co poszukiwanie brało pod uwagę, co z tego wybrało i jak skończyła się gra. Samo rozegranie kolejnej partii nie dawałoby jeszcze takiego materiału do nauki. Tu wcześniejsza rozgrywka mogła zmienić sposób, w jaki program patrzył na kolejną pustą planszę.
