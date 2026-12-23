export const posts = [
  {
    slug:"reading-gold", topic:"Market data", title:"Why two gold prices can both be right",
    paragraphs:[
      "A headline might quote yesterday’s close while the chart shows a price from this minute. Start by matching the timestamps and checking whether each price is a bid, an ask or a last trade.",
      "Next, check the units. A spot price per troy ounce and the value of a futures contract describe different quantities. Record the source, unit and time together before comparing observations.",
      "Try opening the saved gold observation beside the chart. Which timestamp belongs to the quote, and which tells you when the collector retrieved it? A new retrieval can return an older observation."
    ], link:"/evidence/xauusd", action:"Check the gold chart",
    image:{alt:"Gold bullion bars representing spot-market pricing."}
  },
  {
    slug:"unfinished-candles",topic:"Chart reading",title:"The candle that hasn’t closed yet",
    paragraphs:[
      "At 10:47 UTC, an hourly bar that began at 10:00 still has thirteen minutes to run. Its closing value can change with every new trade.",
      "Suppose that bar opened at 100 and the latest trade was 103. At 10:58 another trade arrives at 99. The same candle has gone from a gain of three percent to a loss of one percent.",
      "For a reproducible comparison, pause the chart and note the capture time. Compare intervals that had already ended on both feeds at that time. Keep the forming bar separate in your notes."
    ],link:"/evidence",action:"Inspect an hourly bar",
    image:{alt:"Financial market chart on a trading screen."}
  },
  {
    slug:"missing-prices",topic:"Portfolio review",title:"What a blank portfolio value means",
    paragraphs:[
      "A share count answers how many units were reported. To calculate their value at a specific moment, you also need a dated price in a known currency.",
      "For example, 40 units priced at 25 would contribute 1,000 in that currency. If the price is missing, entering zero would make the entire position disappear from the total.",
      "Keep the quantity visible, flag the missing price and label any subtotal with the positions it includes. A reviewer can then see exactly what evidence is still needed."
    ],link:"/dashboard",action:"Review the sample portfolio",
    image:{alt:"Calculator and financial paperwork representing portfolio valuation."}
  },
  {
    slug:"reading-a-spread",topic:"Paper checks",title:"Reading the gap between bid and ask",
    paragraphs:[
      "A quote has two sides. In the synthetic gold sample, the displayed bid is 3,500.990 and the ask is 3,501.010 USD per ounce.",
      "Subtracting the bid from the ask gives a spread of 0.020. The midpoint is 3,501.000. Neither displayed side equals that midpoint.",
      "When documenting a paper replay, record which side the example uses and the time of the observation. That lets a second reader reconstruct the arithmetic without assuming a real fill."
    ],link:"/evidence/usgold",action:"Inspect the synthetic quote",
    image:{alt:"Market data dashboard with charts and metrics."}
  },
  {
    slug:"matching-intervals",topic:"Research methods",title:"A missing hour can shift an entire comparison",
    paragraphs:[
      "Imagine one series contains 09:00, 10:00 and 11:00 UTC. A second series contains only 09:00 and 11:00. Pairing rows by position would put two different hours side by side.",
      "Match the timestamps first. In this example, two intervals line up and the 10:00 observation has no partner. A missing bar tells you nothing about whether its price changed.",
      "Include the interval length and number of matched bars alongside a comparison. Those two details help readers spot differences between snapshots."
    ],link:"/evidence",action:"Compare two pairs",
    image:{alt:"Laptop displaying analytics and data visualizations."}
  },
  {
    slug:"source-trail",topic:"News literacy",title:"Follow a headline back to its observation",
    paragraphs:[
      "A story published this morning can describe a figure collected weeks earlier. The publication time in the feed tells you when the outlet released the article.",
      "Open the original report and find the observation period. Look for the unit, the source of the figure and whether the author is describing an initial estimate or a revision.",
      "Keep those details with the story link. When the next update arrives, compare periods and editions before interpreting a change in the headline number."
    ],link:"/news",action:"Browse business headlines",
    image:{alt:"Newspapers representing source reporting and news literacy."}
  },
];
