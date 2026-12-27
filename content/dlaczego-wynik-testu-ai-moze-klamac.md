---
title: "Dlaczego świetny wynik testu AI może być złudzeniem"
excerpt: "Model może zdobywać punkty na benchmarku, nie rozwiązując naprawdę nowych problemów. Jednym z powodów jest zanieczyszczenie danych testowych materiałem, który wcześniej trafił do treningu."
date: "2026-12-29"
category: "ai"
author: "Poza Szumem"
keywords: ["AI", "benchmarki", "zanieczyszczenie danych", "ewaluacja modeli", "generalizacja", "testy"]
sources:
  - title: "Dong i in. — Generalization or Memorization: Data Contamination and Trustworthy Evaluation for Large Language Models (ACL Findings, 2024)"
    url: "https://aclanthology.org/2024.findings-acl.716/"
  - title: "Dekoninck, Müller i Vechev — ConStat (NeurIPS 2024)"
    url: "https://proceedings.neurips.cc/paper_files/paper/2024/hash/a7f89793b9e6f8c6568dbbb6ff727b9b-Abstract-Conference.html"
  - title: "Deng i in. — Investigating Data Contamination in Modern Benchmarks for Large Language Models (NAACL 2024)"
    url: "https://aclanthology.org/2024.naacl-long.482/"
---

Wynik testu jest wygodną liczbą. Można go umieścić w tabeli, porównać z poprzednią wersją modelu i pokazać na prezentacji. Jeśli system odpowiada poprawnie na dziewięćdziesiąt pytań na sto, wygląda na mocniejszy niż ten, który radzi sobie z siedemdziesięcioma. Problem zaczyna się wtedy, gdy część pytań z testu nie jest dla modelu nowa. Mogła znaleźć się w jego danych treningowych, w omówieniach, repozytoriach lub materiałach pochodnych.

W uczeniu maszynowym benchmark ma pełnić rolę egzaminu. Zestaw zadań jest oddzielony od danych, na których model się uczy, a wynik ma pokazać, czy system potrafi przenieść zdobytą umiejętność na nowe przykłady. Ta logika przypomina szkolny sprawdzian: nie chodzi o to, czy uczeń zapamiętał odpowiedzi z arkusza, ale czy rozumie materiał na tyle, by rozwiązać inne zadanie.

W przypadku dużych modeli językowych oddzielenie tych zbiorów jest trudniejsze, niż brzmi. Modele trenuje się na ogromnych korpusach tekstu, których pełna zawartość nie zawsze jest jawna. W sieci znajdują się publiczne benchmarki, ich kopie, rozwiązania, dyskusje i artykuły opisujące odpowiedzi. Nawet jeśli dokładny plik testowy nie został świadomie dodany do treningu, jego treść może być obecna w innej formie.

To zjawisko nazywa się zanieczyszczeniem danych testowych. Najprostszy przypadek jest oczywisty: pytanie i odpowiedź trafiają do zbioru treningowego, a model później widzi to samo zadanie podczas oceny. Bardziej subtelne sytuacje obejmują parafrazy, fragmenty kodu, przykładowe rozwiązania lub dane pochodne, które zachowują istotną część informacji.

Nie oznacza to, że każdy wysoki wynik jest fałszywy. Model może rzeczywiście rozumować, a jednocześnie znać część testu z wcześniejszego kontaktu. Trudność polega na rozdzieleniu tych dwóch źródeł sukcesu. Samo podobieństwo tekstowe nie wystarcza: model może znać ogólną wiedzę potrzebną do rozwiązania zadania, nie widząc konkretnego przykładu. Z drugiej strony brak identycznego ciągu znaków nie dowodzi, że test był dla niego nowy.

Badacze próbują więc sprawdzać nie tylko to, czy tekst pytania pojawił się w korpusie, ale także czy wynik utrzymuje się po zmianie formy zadania. W pracy opublikowanej w 2024 roku na konferencji ACL autorzy przedstawili metody wykrywania zanieczyszczenia na podstawie rozkładu odpowiedzi modelu. Ich podejście zwraca uwagę na sytuacje, w których model zachowuje się nienaturalnie pewnie wobec przykładów, które mógł wcześniej widzieć.

Inny kierunek reprezentuje ConStat, praca zaprezentowana na NeurIPS 2024. Autorzy proponują patrzeć na zanieczyszczenie przez pryzmat sztucznie zawyżonego wyniku, który nie przenosi się na przeformułowane próbki, podobne zadania lub inne benchmarki. To ważne przesunięcie: zamiast próbować odgadnąć, co dokładnie znalazło się w zbiorze treningowym, badacze sprawdzają, czy deklarowana umiejętność rzeczywiście generalizuje.

Dla użytkownika końcowego ma to praktyczne znaczenie. Wynik modelu na publicznym teście nie mówi automatycznie, jak poradzi sobie w nowym repozytorium kodu, z dokumentem napisanym innym językiem albo z przypadkiem, którego nie ma w typowych przykładach. Dobrze zaprojektowana ewaluacja powinna obejmować świeże zadania, różne warianty tego samego problemu, próbki pochodzące z realnego środowiska oraz ocenę błędów, a nie tylko średnią skuteczność.

Szczególnie istotne jest to przy porównywaniu modeli różnych dostawców. Jeśli jeden system był trenowany na danych zawierających część benchmarku, a drugi nie, tabela wyników może mierzyć nie tylko zdolności, ale także historię dostępu do testu. To utrudnia uczciwe rankingi i może prowadzić do błędnych decyzji zakupowych.

Nie ma jednego prostego testu, który rozwiązuje problem. Warto łączyć kontrolę pochodzenia danych, analizę podobieństwa, testy odporności na parafrazy i niezależne zestawy zadań tworzone po zamrożeniu wersji modelu. W zastosowaniach produkcyjnych najlepiej sprawdzają się także testy oparte na własnych przypadkach użytkownika, których model nie mógł wcześniej znać.

Benchmark pozostaje użytecznym narzędziem, ale nie jest wyrokiem ani pełnym opisem kompetencji. Liczba na wykresie ma sens dopiero wtedy, gdy wiadomo, co dokładnie zostało zmierzone i czy zadanie rzeczywiście było dla modelu nowe.

Problem zanieczyszczenia staje się jeszcze bardziej złożony, gdy model nie zapamiętał całej odpowiedzi, ale zetknął się z charakterystycznym fragmentem zadania. Może wtedy rozpoznać schemat, przypomnieć sobie rozwiązanie albo odtworzyć odpowiedź na podstawie skojarzeń. Wykrywanie dosłownego kopiowania nie wystarczy, bo wiedza może przetrwać zmianę kolejności słów, tłumaczenie lub parafrazę.

Warto również pamiętać, że test może być publiczny z dobrego powodu: niezależni badacze powinni móc sprawdzić wynik. Otwartość ma jednak cenę. Gdy zestaw zadań jest dostępny przez lata, staje się częścią ekosystemu tekstów, które mogą trafiać do przyszłych danych treningowych. Dlatego coraz większe znaczenie mają prywatne lub świeżo tworzone zestawy ewaluacyjne, a także testy wykonywane po zamrożeniu konkretnej wersji modelu.

Nie należy przy tym utożsamiać zapamiętania przykładu z brakiem zdolności. Ludzie również uczą się na zadaniach wzorcowych, a pamięć jest częścią kompetencji. Problem pojawia się wtedy, gdy wynik ma świadczyć o umiejętności rozwiązywania nowych problemów, podczas gdy część sukcesu pochodzi z wcześniejszego kontaktu z tym samym testem. To błąd interpretacji pomiaru, niekoniecznie dowód, że model nie potrafi niczego poza kopiowaniem.

W praktyce warto pytać dostawcę nie tylko o procent poprawnych odpowiedzi, lecz także o pochodzenie zestawu, datę jego utworzenia, możliwość wystąpienia przecieku oraz wyniki na zadaniach prywatnych. Dobre porównanie powinno obejmować kilka niezależnych źródeł i analizę jakości błędów. Jeśli model radzi sobie świetnie z publicznym egzaminem, ale wyraźnie słabiej po zmianie sformułowania polecenia, to sygnał, że liczba punktów nie opowiada całej historii.