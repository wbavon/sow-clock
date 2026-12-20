# Demo video script (under two minutes, entrant narrates)

Record the screen of https://wbavon.github.io/sow-clock/ while you speak. The entrant
must explain the project in their own voice. Keep it under 2:00.

0:00–0:12  This is Sow Clock, an open agentic website that turns real frost history into
           a planting calendar. I'm Wang Yunbo.
0:12–0:30  I type Beijing. The page asks Open-Meteo's geocoding service and offers the
           matching places. I pick Beijing, China. It pulls ten years of daily minimum
           temperature from the ERA5 archive.
0:30–0:55  Here is what matters: the median last spring frost is March 26, with a
           10th–90th percentile range of March 22 to April 1. First autumn frost is
           November 4, 219 frost-free days. The year-by-year table below shows the real
           record behind the numbers.
0:55–1:15  I add tomato, variety Sungold, South bed. Sow Clock anchors its dates on the
           median: start indoors January 29 to February 12, plant out April 2 to 9,
           harvest from June 1. I add a carrot, direct sow March 12 to 19. The plan is
           mine — I can remove a crop.
1:15–1:32  Now the assistant. I paste my own model key in the settings and ask it a
           question. The front agent hands the frost-date question to a second agent,
           planting_advisor, which reads the page's own site state and answers from the
           same dates the page shows. Nothing is invented.
1:32–1:50  The whole site is static HTML and JavaScript, with no server and no key of
           its own. It implements the Open Agentic Web manifest and a two-agent network, seven
           site actions, a read-only action bridge other sites can call, and a confirmation
           dialog before clearing the plan. The official Stage 1 conformance check passes.
1:50–1:58  Sow Clock is on GitHub Pages and open source. Thanks!
