type Publisher = {
  initials: string;
  color: string;
  policy: string;
  // Use only locally hosted artwork cleared for this placement.
  logo?: string;
};

export const publishers: Record<string, Publisher | undefined> = {
  "Bank of Canada": { initials:"BoC", color:"#91354a", policy:"https://www.bankofcanada.ca/terms/" },
  "Bank of England": { initials:"BoE", color:"#263d69", policy:"https://www.bankofengland.co.uk/legal" },
  "Bank for International Settlements": { initials:"BIS", color:"#325474", policy:"https://www.bis.org/about/terms-conditions" },
  "European Central Bank": { initials:"ECB", color:"#204998", policy:"https://www.ecb.europa.eu/services/disclaimer/html/index.en.html" },
  "Federal Reserve": { initials:"Fed", color:"#264e45", policy:"https://www.federalreserve.gov/disclaimer.htm" },
  "Financial Stability Board": { initials:"FSB", color:"#51447a", policy:"https://www.fsb.org/terms_conditions/" },
  "International Monetary Fund": { initials:"IMF", color:"#175e8a", policy:"https://www.imf.org/en/about/brand/use-of-the-imf-seal" },
  "OECD": { initials:"OECD", color:"#146371", policy:"https://www.oecd.org/en/about/the-oecd-visual-identity.html" },
  "Reserve Bank of Australia": { initials:"RBA", color:"#784724", policy:"https://www.rba.gov.au/copyright/" },
  "World Bank": { initials:"WB", color:"#074e81", policy:"https://www.worldbank.org/en/about/legal/terms-and-conditions" },
};
