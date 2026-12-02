/* App page: language + theme toggles. Shares localStorage keys 'language' and 'theme' with the landing page. */
(function () {
  var NAV_HTML = "                    <!-- Language + theme toggles (same as landing page) -->\n                    <div class=\"flex items-center gap-1 p-1 rounded-full bg-gray-100 dark:bg-gray-800\" id=\"appLangToggle\">\n                        <button onclick=\"setLanguage('en')\" class=\"lang-btn lang-en p-2 rounded-full hover:bg-white dark:hover:bg-gray-700 transition-all\" title=\"English\">\ud83c\uddec\ud83c\udde7</button>\n                        <button onclick=\"setLanguage('nl')\" class=\"lang-btn lang-nl p-2 rounded-full hover:bg-white dark:hover:bg-gray-700 transition-all\" title=\"Nederlands\">\ud83c\uddf3\ud83c\uddf1</button>\n                        <button onclick=\"setLanguage('fr')\" class=\"lang-btn lang-fr p-2 rounded-full hover:bg-white dark:hover:bg-gray-700 transition-all\" title=\"Fran\u00e7ais\">\ud83c\uddeb\ud83c\uddf7</button>\n                    </div>\n                    <button onclick=\"toggleDarkMode()\" class=\"p-3 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-all\" title=\"Toggle Dark Mode\" id=\"themeToggleBtn\">\n                        <i class=\"fas fa-moon text-xl dark-mode-icon\"></i>\n                        <i class=\"fas fa-sun text-xl light-mode-icon hidden\"></i>\n                    </button>\n";
  var CSS = "      /* App theme + language toggles */\n      .lang-btn.active-lang { background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.15); }\n      [data-theme=\"dark\"] .lang-btn.active-lang { background: #374151; }\n      [data-theme=\"dark\"] body { background: #0a0a0a !important; color: #f5f5f7 !important; }\n      [data-theme=\"dark\"] .glass { background: rgba(20,20,20,0.88) !important; border-color: #3a3a3a !important; box-shadow: none; }\n      [data-theme=\"dark\"] .bg-white, [data-theme=\"dark\"] .bg-gray-50, [data-theme=\"dark\"] .bg-gray-100 { background-color: #1c1c1e !important; color: #f5f5f7 !important; }\n      [data-theme=\"dark\"] .bg-gray-200 { background-color: #2c2c2e !important; }\n      [data-theme=\"dark\"] .text-gray-900, [data-theme=\"dark\"] .text-gray-800, [data-theme=\"dark\"] .text-gray-700 { color: #f5f5f7 !important; }\n      [data-theme=\"dark\"] .text-gray-600, [data-theme=\"dark\"] .text-gray-500, [data-theme=\"dark\"] .text-gray-400 { color: #a1a1aa !important; }\n      [data-theme=\"dark\"] .border-gray-100, [data-theme=\"dark\"] .border-gray-200, [data-theme=\"dark\"] .border-gray-300 { border-color: #3a3a3c !important; }\n      [data-theme=\"dark\"] input:not(.bg-transparent), [data-theme=\"dark\"] textarea, [data-theme=\"dark\"] select { background-color: #2c2c2e !important; color: #f5f5f7 !important; border-color: #48484a !important; }\n      [data-theme=\"dark\"] input::placeholder, [data-theme=\"dark\"] textarea::placeholder { color: #8e8e93 !important; }\n      [data-theme=\"dark\"] input[type=\"range\"] { background: #48484a !important; }\n      [data-theme=\"dark\"] .bg-green-50, [data-theme=\"dark\"] .bg-blue-50, [data-theme=\"dark\"] .bg-yellow-50, [data-theme=\"dark\"] .bg-purple-50, [data-theme=\"dark\"] .bg-orange-50, [data-theme=\"dark\"] .bg-red-50, [data-theme=\"dark\"] .bg-indigo-50 { background-color: rgba(255,255,255,0.08) !important; }\n      [data-theme=\"dark\"] .text-green-700 { color: #86efac !important; }\n      [data-theme=\"dark\"] .text-blue-700, [data-theme=\"dark\"] .text-blue-600 { color: #93c5fd !important; }\n      [data-theme=\"dark\"] .text-yellow-700 { color: #fde68a !important; }\n      [data-theme=\"dark\"] .text-purple-600, [data-theme=\"dark\"] .text-purple-700 { color: #d8b4fe !important; }\n      [data-theme=\"dark\"] .hover\\:bg-gray-50:hover, [data-theme=\"dark\"] .hover\\:bg-gray-100:hover, [data-theme=\"dark\"] .hover\\:bg-gray-200:hover { background-color: #2c2c2e !important; }\n";
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  var anchor = document.getElementById("compareBtn");
  if (anchor && !document.getElementById("themeToggleBtn")) {
    var holder = document.createElement("div"); holder.innerHTML = NAV_HTML;
    while (holder.firstChild) anchor.parentNode.insertBefore(holder.firstChild, anchor);
  }
})();

    (function () {
      var D = [
        ["Calculate your charging speed", "Bereken je laadsnelheid", "Calculez votre vitesse de charge"],
        ["in seconds", "in enkele seconden", "en quelques secondes"],
        ["Choose your vehicle and discover how many km you can charge per hour", "Kies je voertuig en ontdek hoeveel km je per uur kunt laden", "Choisissez votre véhicule et découvrez combien de km vous pouvez recharger par heure"],
        ["Vehicles", "Voertuigen", "Véhicules"],
        ["Real-time data", "Realtime data", "Données en temps réel"],
        ["Fast calculations", "Snelle berekeningen", "Calculs rapides"],
        ["Current subscription:", "Huidig abonnement:", "Abonnement actuel :"],
        ["Free", "Gratis", "Gratuit"],
        ["Quick Start", "Snelstart", "Démarrage rapide"],
        ["Upgrade", "Upgraden", "Mettre à niveau"],
        ["Compare", "Vergelijken", "Comparer"],
        ["Choose your vehicle", "Kies je voertuig", "Choisissez votre véhicule"],
        ["My Vehicles", "Mijn voertuigen", "Mes véhicules"],
        ["Quick Select from My Vehicles", "Snel kiezen uit mijn voertuigen", "Sélection rapide parmi mes véhicules"],
        ["Charging Power", "Laadvermogen", "Puissance de charge"],
        ["Slow (7 kW)", "Langzaam (7 kW)", "Lent (7 kW)"],
        ["Fast (50 kW)", "Snel (50 kW)", "Rapide (50 kW)"],
        ["Ultra (350 kW)", "Ultra (350 kW)", "Ultra (350 kW)"],
        ["Battery Charge Range", "Laadbereik batterij", "Plage de charge de la batterie"],
        ["(Affects charging speed)", "(Beïnvloedt de laadsnelheid)", "(Influence la vitesse de charge)"],
        ["Start Battery Level", "Start batterijniveau", "Niveau de batterie initial"],
        ["Target Battery Level", "Doel batterijniveau", "Niveau de batterie cible"],
        ["Empty (0%)", "Leeg (0%)", "Vide (0%)"],
        ["Optimal (20-80%)", "Optimaal (20-80%)", "Optimal (20-80%)"],
        ["Full (100%)", "Vol (100%)", "Plein (100%)"],
        ["Tip: 20-80% is fastest (peak charging power)", "Tip: 20-80% is het snelst (piek laadvermogen)", "Astuce : 20-80% est le plus rapide (puissance de charge maximale)"],
        ["Available charging time", "Beschikbare laadtijd", "Temps de charge disponible"],
        ["(Optional - for range calculation)", "(Optioneel - voor actieradius)", "(Facultatif - pour l'autonomie)"],
        ["Quick (5 min)", "Kort (5 min)", "Rapide (5 min)"],
        ["Shopping (30 min)", "Winkelen (30 min)", "Courses (30 min)"],
        ["Lunch (120 min)", "Lunch (120 min)", "Déjeuner (120 min)"],
        ["How much time do you have to charge?", "Hoeveel tijd heb je om te laden?", "De combien de temps disposez-vous pour charger ?"],
        ["Electricity Price", "Stroomprijs", "Prix de l'électricité"],
        ["Home (€0.10)", "Thuis (€0.10)", "Maison (€0.10)"],
        ["Average (€0.30)", "Gemiddeld (€0.30)", "Moyen (€0.30)"],
        ["Fast (€0.70)", "Snel (€0.70)", "Rapide (€0.70)"],
        ["Price per kWh (incl. VAT and costs)", "Prijs per kWh (incl. btw en kosten)", "Prix par kWh (TVA et frais inclus)"],
        ["Calculate Charging Speed & Range", "Bereken laadsnelheid & actieradius", "Calculer vitesse de charge et autonomie"],
        ["Charging Speed", "Laadsnelheid", "Vitesse de charge"],
        ["Effective Power (kW)", "Effectief vermogen (kW)", "Puissance effective (kW)"],
        ["Charging Time", "Laadtijd", "Temps de charge"],
        ["Range/hour (km)", "Bereik/uur (km)", "Autonomie/heure (km)"],
        ["Charging Cost", "Laadkosten", "Coût de charge"],
        ["Estimated range with available time", "Geschat bereik met beschikbare tijd", "Autonomie estimée avec le temps disponible"],
        ["kilometers", "kilometer", "kilomètres"],
        ["Energy Added", "Toegevoegde energie", "Énergie ajoutée"],
        ["Final SOC", "Eind-SOC", "SOC final"],
        ["Energy Used", "Verbruikte energie", "Énergie utilisée"],
        ["Cost per Hour", "Kosten per uur", "Coût par heure"],
        ["Cost per 100km", "Kosten per 100 km", "Coût aux 100 km"],
        ["Save to My Vehicles", "Opslaan in mijn voertuigen", "Enregistrer dans mes véhicules"],
        ["Compare Vehicles", "Voertuigen vergelijken", "Comparer les véhicules"],
        ["Vehicle Not Found?", "Voertuig niet gevonden?", "Véhicule introuvable ?"],
        ["Staat je elektrische vehicle niet in onze database? Laat het ons weten en we voegen het toe!", "Staat je elektrische voertuig niet in onze database? Laat het ons weten en we voegen het toe!", "Votre véhicule électrique n'est pas dans notre base ? Dites-le-nous et nous l'ajouterons !"],
        ["Merk *", "Merk *", "Marque *"],
        ["Jaar (optioneel)", "Jaar (optioneel)", "Année (facultatif)"],
        ["Batterijcapaciteit (kWh, optioneel)", "Batterijcapaciteit (kWh, optioneel)", "Capacité de la batterie (kWh, facultatif)"],
        ["Extra informatie (optioneel)", "Extra informatie (optioneel)", "Informations supplémentaires (facultatif)"],
        ["Verstuur Suggestie", "Verstuur suggestie", "Envoyer la suggestion"],
        ["Select vehicles to compare charging performance", "Selecteer voertuigen om laadprestaties te vergelijken", "Sélectionnez des véhicules pour comparer les performances de charge"],
        ["Search vehicles to compare (max 4)", "Zoek voertuigen om te vergelijken (max 4)", "Rechercher des véhicules à comparer (max 4)"],
        ["Selected vehicles:", "Geselecteerde voertuigen:", "Véhicules sélectionnés :"],
        ["No vehicles selected yet", "Nog geen voertuigen geselecteerd", "Aucun véhicule sélectionné"],
        ["Compare selected vehicles", "Vergelijk geselecteerde voertuigen", "Comparer les véhicules sélectionnés"],
        ["Vehicle Comparison", "Voertuigvergelijking", "Comparaison de véhicules"],
        ["Charging performance side by side", "Laadprestaties naast elkaar", "Performances de charge côte à côte"],
        ["Back to calculator", "Terug naar de rekenmachine", "Retour au calculateur"],
        ["Account Settings", "Accountinstellingen", "Paramètres du compte"],
        ["Manage Subscription", "Abonnement beheren", "Gérer l'abonnement"],
        ["Admin Dashboard", "Beheerdashboard", "Tableau de bord admin"],
        ["Logout", "Uitloggen", "Se déconnecter"],
        ["Search your vehicle (e.g. Tesla Model 3, Dacia Spring)", "Zoek je voertuig (bv. Tesla Model 3, Dacia Spring)", "Cherchez votre véhicule (p. ex. Tesla Model 3, Dacia Spring)"],
        ["Type to search...", "Typ om te zoeken...", "Tapez pour rechercher..."]
      ];
      var IDX = {}, LANGS = ["en", "nl", "fr"];
      D.forEach(function (row) { row.forEach(function (s) { IDX[s] = row; }); });
      function tr(s, li) { var row = IDX[s]; return row ? row[li] : null; }
      function walk(root, li) {
        if (!root) return;
        var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, nodes = [];
        while ((n = w.nextNode())) nodes.push(n);
        nodes.forEach(function (t) {
          var p = t.parentNode; if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
          var raw = t.nodeValue, s = raw.trim(); if (!s) return;
          var r = tr(s, li); if (r && r !== s) t.nodeValue = raw.replace(s, r);
        });
        if (root.querySelectorAll) root.querySelectorAll("[placeholder],[title]").forEach(function (el) {
          ["placeholder", "title"].forEach(function (a) {
            var v = el.getAttribute(a); if (!v) return; var r = tr(v.trim(), li); if (r && r !== v) el.setAttribute(a, r);
          });
        });
      }
      var busy = false, timer = null, cur = 1;
      function apply() { busy = true; walk(document.body, cur); busy = false; }
      window.setLanguage = function (lang) {
        if (LANGS.indexOf(lang) < 0) lang = "nl";
        cur = LANGS.indexOf(lang);
        try { localStorage.setItem("language", lang); } catch (e) {}
        document.documentElement.setAttribute("lang", lang);
        document.querySelectorAll(".lang-btn").forEach(function (b) { b.classList.remove("active-lang"); });
        var a = document.querySelector(".lang-" + lang); if (a) a.classList.add("active-lang");
        apply();
      };
      function setIcons(theme) {
        var d = document.querySelector(".dark-mode-icon"), l = document.querySelector(".light-mode-icon");
        if (d && l) { d.classList.toggle("hidden", theme === "dark"); l.classList.toggle("hidden", theme !== "dark"); }
      }
      function setTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        document.documentElement.classList.toggle("dark", theme === "dark");
        try { localStorage.setItem("theme", theme); } catch (e) {}
        setIcons(theme);
      }
      window.toggleDarkMode = function () {
        setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
      };
      var saved = "nl", theme = "light";
      try { saved = localStorage.getItem("language") || "nl"; theme = localStorage.getItem("theme") || "light"; } catch (e) {}
      setTheme(theme);
      window.setLanguage(saved);
      new MutationObserver(function () {
        if (busy) return; clearTimeout(timer); timer = setTimeout(apply, 80);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    })();
    
