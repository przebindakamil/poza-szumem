---
title: "Jak sztuczna inteligencja nauczyła się przewidywać strukturę białek"
excerpt: "Z kolejności aminokwasów AlphaFold potrafi przewidzieć przestrzenny kształt białka. Równie ważne jest to, że pokazuje, którym częściom tej układanki sam ufa najmniej."
date: "2026-12-11"
category: ai
author: "Poza Szumem"
keywords:
  - AlphaFold
  - struktura białek
  - aminokwasy
  - CASP14
sources:
  - title: "John Jumper i in., Highly accurate protein structure prediction with AlphaFold, Nature (2021)"
    url: "https://doi.org/10.1038/s41586-021-03819-2"
  - title: "EMBL-EBI, AlphaFold Protein Structure Database: FAQ"
    url: "https://alphafold.ebi.ac.uk/faq"
  - title: "EMBL-EBI, What AlphaFold 3 struggles with"
    url: "https://www.ebi.ac.uk/training/online/courses/alphafold/alphafold-3-and-alphafold-server/introducing-alphafold-3/what-alphafold-3-struggles-with/"
---

Na jednym z obrazów w bazie AlphaFold białko można obrócić do góry nogami. Wstęga odsłania zwinięte fragmenty, płaskie odcinki i luźne końce. Najłatwiej uznać, że niebieski i pomarańczowy różnią się tu jak kolory krajów na mapie. W rzeczywistości oznaczają coś ciekawszego: model nie ufa całemu obrazowi w tym samym stopniu. Można obrócić widok i zobaczyć pomarańczową końcówkę za każdym razem w tym samym miejscu, a mimo to nie mieć dobrego powodu, by wierzyć właśnie w to jej położenie.

Te kolory są dobrym wejściem w historię odkrycia, które często streszcza się tak: komputer nauczył się, jak składają się białka. Nauczył się czegoś bardziej określonego. Z zapisu kolejności aminokwasów potrafi w wielu wypadkach przewidzieć, jak białko wygląda w przestrzeni. To co innego niż odtworzenie całej drogi, jaką cząsteczka przebywa od powstania do przyjęcia określonego kształtu. Z odcisku buta można wywnioskować, jak wyglądała jego podeszwa. Trudniej odtworzyć z niego każdy krok. Wynik może więc odpowiadać na pytanie o położenie fragmentów białka, nie mówiąc nic pewnego o kolejności ich ruchów.

## Informacja ukryta w różnicach

Sekwencja białka wygląda jak tekst złożony z krótkiego alfabetu. Każda litera oznacza inny aminokwas. Czytając od początku do końca, dowiemy się, które fragmenty stykają się wzdłuż nici, ale niekoniecznie, które zbliżą się do siebie po jej zwinięciu. Sąsiedztwo w przestrzeni może połączyć miejsca oddalone na liście o dziesiątki pozycji. To przestrzenne sąsiedztwo pomaga wyjaśnić, jak oddalone w sekwencji fragmenty wspólnie tworzą część białka potrzebną do jego działania.

Jednego z tropów dostarcza ewolucja. Pokrewne białka przypominają odmiany tego samego tekstu: noszą ślady wspólnego pochodzenia, ale nie wszędzie zachowały te same litery. Jeżeli zmiana w jednym miejscu często występuje razem ze zmianą w drugim, można podejrzewać, że obu miejscom trudno zmieniać się niezależnie. Czasem chodzi o to, że są blisko w przestrzeni i jedna zmiana sprzyja drugiej. Nie musi tak być: współwystępowanie może świadczyć choćby o wspólnym pochodzeniu badanych sekwencji. Sygnał ma wartość wtedy, kiedy da się go rozpatrywać obok wielu innych.

AlphaFold2 łączył takie zależności z informacją o wcześniej poznanych strukturach. Podczas uczenia komputer zestawiał sekwencje i struktury, które badacze określili eksperymentalnie. Potem dla nowego białka mógł powiązać dwa rodzaje wskazówek: co zmieniało się w odpowiednich miejscach pokrewnych sekwencji i jakie relacje przestrzenne są ze sobą zgodne. Jeśli trzy punkty mają tworzyć jedną figurę, nie można wybierać każdej odległości osobno i liczyć na to, że całość będzie miała sens. Model dopracowuje wspólny obraz, zamiast przyjmować pierwszy pasujący układ.

To podejście nie polega na przewijaniu filmu z wnętrza komórki. Jest bliższe odtwarzaniu budynku na podstawie planu i wiedzy o tym, gdzie zwykle spotykają się jego ściany. Różnica ma znaczenie także wtedy, gdy rysunek okaże się trafny. Budynek może mieć kilka stanów: drzwi bywają otwarte albo zamknięte. Cząsteczki też zmieniają kształt. Obraz jednego ułożenia nie mówi, jak często pojawiają się inne ani w jakich warunkach można je zobaczyć.

Eksperymenty, do których porównuje się obliczenia, również nie dają zwykłego zdjęcia cząsteczki. Badacze wyznaczają model z pomiarów. W zależności od metody i od samej próbki nie każdy kawałek białka jest równie dobrze widoczny. To dlatego w teście trafności liczy się nie tylko to, czy model przypomina obiekt w całości. Można pytać, ile punktów przebiegu nici zostało poprawnie odtworzonych i jak bardzo rozmija się położenie tych, które przewidziano gorzej. Jedna liczba pomaga porównać metody na tym samym zestawie, lecz nie zastępuje zajrzenia do konkretnej struktury.

Jest też różnica między oceną całego białka a oceną jego poszczególnych domen, czyli większych fragmentów o własnej budowie. Ktoś może narysować oba człony składanej lampki bardzo precyzyjnie, a mimo to ustawić przegub pod niewłaściwym kątem. W białku podobne rozróżnienie pozwala nie odrzucić poprawnej informacji o pojedynczej części tylko dlatego, że reszta układu jest niepewna. Pozwala też uniknąć odwrotnej pomyłki, kiedy na podstawie dwóch dobrych fragmentów ufa się całemu rysunkowi.

## Skąd wiadomo, że to działa?

W konkursie CASP zespoły dostają do przewidzenia struktury, których wyniki eksperymentalne nie są jeszcze publiczne. W takim teście moment porównania jest szczególny: barwną wstęgę łatwo narysować, ale dopiero wtedy widać, czy jej przebieg rzeczywiście zgadza się z pomiarem. W edycji CASP14 wyniki AlphaFold2 okazały się wyraźnie lepsze od wyników konkurencyjnych metod; dla wielu zadań przewidywania były bliskie strukturom eksperymentalnym. Nie był to dowód, że każde białko wygląda tak, jak narysuje je sieć. Był to mocny dowód, że metoda sprawdza się także poza zestawem struktur znanych z publikacji.

Wróćmy do kolorów. Jeden z wyników AlphaFold, nazywany pLDDT, opisuje przewidywaną wiarygodność lokalnego kształtu. Niebieski fragment daje zwykle więcej powodów do zaufania niż pomarańczowy. To nie jest kolor rzeczywistej cząsteczki ani prawdopodobieństwo, że cały model jest poprawny. Można dobrze odtworzyć dwa fragmenty z osobna i wciąż nie wiedzieć, jak jeden jest obrócony względem drugiego. Jak przy dwóch dokładnie narysowanych mapach wysp: linie brzegowe mogą się zgadzać, choć nadal nie wiemy, gdzie położyć drugą mapę względem pierwszej.

Do oceny tej drugiej wątpliwości służy wykres przewidywanego błędu wzajemnego położenia, PAE. Widać na nim, czy sieć ufa położeniu dwóch części względem siebie. To bywa ważniejsze od pierwszego wrażenia z obrazka. Pomarańczowy koniec może być trudny do przewidzenia, bo jest ruchliwy lub nie ma stałego kształtu. Może też oznaczać, że model ma za mało wskazówek. Sam kolor nie pozwala tych sytuacji rozdzielić.

Także kolejne wersje, w tym AlphaFold 3, rozszerzyły zakres przewidywań, między innymi o struktury układów, w których białko występuje w towarzystwie innych cząsteczek. Nie zniknęła przez to różnica między modelem a pomiarem. Ładny, statyczny widok nadal nie pokazuje całego ruchu cząsteczki, a to, czy dwa jej fragmenty stykają się w obrazie, nie rozstrzyga jeszcze, co robią w żywej komórce.

Dlatego w tym wynalazku możliwość obejrzenia dobrej struktury jest tylko połową korzyści. Drugą jest możliwość zobaczenia, gdzie kończy się wiarygodność rysunku. Zanim poświęci się czas na badanie wybranego fragmentu białka, warto wiedzieć, czy model dobrze uzasadnia wybór, czy jedynie podsuwa go do sprawdzenia. Na ekranie obie rzeczy mogą wyglądać podobnie. W laboratorium to dwa różne punkty wyjścia.
