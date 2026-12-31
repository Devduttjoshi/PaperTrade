/**
 * Screener Academy — Progressive Fundamental Analysis Game Levels
 *
 * Educational snapshot metrics cover core fundamental analysis parameters
 * (Market Cap, Sales, 3Y Sales/Profit CAGR, OPM, P/E, P/B, PEG, ROE, ROCE,
 * D/E, Interest Coverage, FCF, CFO/EBITDA, Promoter Holding, Pledging,
 * EV/EBITDA, Working Capital Days, Dividend Yield).
 *
 * All company numbers are curated educational snapshots illustrating real
 * sector business models and are clearly marked as educational benchmarks.
 */

export interface ParameterGuide {
  name: string;
  formula: string;
  idealRange: string;
  meaning: string;
}

export interface ScreenerStockSnapshot {
  symbol: string;
  name: string;
  sector: string;
  note: string;
  metrics: Record<string, string>;
}

export interface ScreenerChallenge {
  id: string;
  prompt: string;
  hint: string;
  options: ScreenerStockSnapshot[];
  correctIndex: number;
  explanation: string;
}

export interface ScreenerLevel {
  id: number;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Master';
  xpReward: number;
  summary: string;
  parameters: ParameterGuide[];
  exampleColumns: string[];
  examples: ScreenerStockSnapshot[];
  challenges: ScreenerChallenge[];
}

export const SCREENER_LEVELS: ScreenerLevel[] = [
  {
    id: 1,
    title: 'Scale & Revenue Growth',
    difficulty: 'Beginner',
    xpReward: 100,
    summary:
      'Start with the foundation of every company profile: how large a business is (Market Cap), how much it sells each year (Sales), and how quickly its top line is compounding.',
    parameters: [
      {
        name: 'Market Cap',
        formula: 'Share Price × Total Shares',
        idealRange: 'Large > ₹20k Cr · Mid ₹5k–20k Cr',
        meaning: 'Total market valuation of the business. Larger firms offer stability; smaller ones offer faster growth with higher swings.',
      },
      {
        name: 'Sales (TTM)',
        formula: 'Trailing 12-Month Revenue',
        idealRange: 'Consistent upward trend',
        meaning: 'Core revenue earned from selling goods or services before deducting expenses.',
      },
      {
        name: 'Sales Growth 3Y',
        formula: '3-Year Revenue CAGR (%)',
        idealRange: '> 12–15% for growth firms',
        meaning: 'Measures durable customer demand rather than a single lucky quarter.',
      },
    ],
    exampleColumns: ['Market Cap', 'Sales (TTM)', 'Sales 3Y CAGR', 'Price / Sales'],
    examples: [
      {
        symbol: 'RELIANCE',
        name: 'Reliance Industries',
        sector: 'Energy / Retail / Telecom',
        note: 'Mega-cap scale with diversified revenue pillars.',
        metrics: { 'Market Cap': '₹19.2 L Cr', 'Sales (TTM)': '₹9.4 L Cr', 'Sales 3Y CAGR': '13.4%', 'Price / Sales': '2.0x' },
      },
      {
        symbol: 'TRENT',
        name: 'Trent Ltd',
        sector: 'Retail',
        note: 'Rapid store expansion driving high 3Y revenue CAGR.',
        metrics: { 'Market Cap': '₹2.2 L Cr', 'Sales (TTM)': '₹15,800 Cr', 'Sales 3Y CAGR': '49.2%', 'Price / Sales': '13.9x' },
      },
      {
        symbol: 'ETERNAL',
        name: 'Eternal (Zomato)',
        sector: 'Digital Commerce',
        note: 'Hyper-growth platform compounding top-line fast.',
        metrics: { 'Market Cap': '₹2.1 L Cr', 'Sales (TTM)': '₹19,200 Cr', 'Sales 3Y CAGR': '68.0%', 'Price / Sales': '10.9x' },
      },
    ],
    challenges: [
      {
        id: 'l1-c1',
        prompt: 'Which company demonstrates the strongest durable 3-year top-line expansion while keeping Price-to-Sales reasonable under 6×?',
        hint: 'Balance high Sales 3Y CAGR with how expensive each rupee of revenue is.',
        options: [
          {
            symbol: 'ALPHA-RETAIL',
            name: 'Mature FMCG Co.',
            sector: 'FMCG',
            note: 'Steady dividend giant.',
            metrics: { 'Market Cap': '₹5.4 L Cr', 'Sales (TTM)': '₹61,000 Cr', 'Sales 3Y CAGR': '4.8%', 'Price / Sales': '8.8x' },
          },
          {
            symbol: 'NOVA-DEF',
            name: 'Defence Tech Co.',
            sector: 'Defence',
            note: 'Strong order-book execution.',
            metrics: { 'Market Cap': '₹1.9 L Cr', 'Sales (TTM)': '₹34,000 Cr', 'Sales 3Y CAGR': '24.5%', 'Price / Sales': '5.6x' },
          },
          {
            symbol: 'HYPE-APP',
            name: 'Momentum Platform',
            sector: 'Digital',
            note: 'Richly priced sales multiple.',
            metrics: { 'Market Cap': '₹95,000 Cr', 'Sales (TTM)': '₹3,900 Cr', 'Sales 3Y CAGR': '28.0%', 'Price / Sales': '24.3x' },
          },
        ],
        correctIndex: 1,
        explanation: 'NOVA-DEF compounds revenue at 24.5% over 3 years at 5.6× Sales—far stronger growth than Mature FMCG and less than a quarter of the valuation multiple of Momentum Platform.',
      },
      {
        id: 'l1-c2',
        prompt: 'A beginner checks "Sales (TTM)" only. Which stock actually risks shrinking core demand?',
        hint: 'Compare 1-year growth against 3-year CAGR to detect stagnation.',
        options: [
          {
            symbol: 'STEEL-X',
            name: 'Cyclical Metals',
            sector: 'Metals',
            note: 'High absolute revenue.',
            metrics: { 'Market Cap': '₹1.6 L Cr', 'Sales (TTM)': '₹2.1 L Cr', 'Sales 1Y': '-8.4%', 'Sales 3Y CAGR': '1.2%' },
          },
          {
            symbol: 'PHARMA-Y',
            name: 'Specialty Pharma',
            sector: 'Pharma',
            note: 'Expanding export mix.',
            metrics: { 'Market Cap': '₹88,000 Cr', 'Sales (TTM)': '₹18,400 Cr', 'Sales 1Y': '+16.2%', 'Sales 3Y CAGR': '14.8%' },
          },
          {
            symbol: 'BEV-Z',
            name: 'Beverage Bottler',
            sector: 'FMCG',
            note: 'Growing distribution.',
            metrics: { 'Market Cap': '₹1.7 L Cr', 'Sales (TTM)': '₹19,200 Cr', 'Sales 1Y': '+21.5%', 'Sales 3Y CAGR': '28.4%' },
          },
        ],
        correctIndex: 0,
        explanation: 'Despite huge headline sales of ₹2.1 L Cr, STEEL-X is shrinking (−8.4% YoY) with near-flat 3Y CAGR (1.2%)—a reminder that scale alone never equals growth.',
      },
      {
        id: 'l1-c3',
        prompt: 'Which metric tells you the total stock market price tag to buy 100% of a company’s equity?',
        hint: 'Price per share alone is misleading without share count.',
        options: [
          {
            symbol: 'CMP',
            name: 'Current Market Price',
            sector: 'Quote Metric',
            note: 'Single share price only.',
            metrics: { Formula: '₹ per share', AffectedBy: 'Stock splits & bonuses', Reliability: 'Never compare alone' },
          },
          {
            symbol: 'MCAP',
            name: 'Market Capitalization',
            sector: 'Scale Metric',
            note: 'Full equity value.',
            metrics: { Formula: 'CMP × Total Shares', AffectedBy: 'Business value & sentiment', Reliability: 'True size benchmark' },
          },
          {
            symbol: 'FACE',
            name: 'Face Value',
            sector: 'Accounting Metric',
            note: 'Nominal book entry.',
            metrics: { Formula: '₹1, ₹2, ₹5 or ₹10', AffectedBy: 'Corporate split ratio', Reliability: 'Not market value' },
          },
        ],
        correctIndex: 1,
        explanation: 'Market Cap equals Share Price × Total Shares. A ₹500 stock can be ten times larger than a ₹5,000 stock depending on outstanding share count.',
      },
    ],
  },
  {
    id: 2,
    title: 'Profit Engine & 3-Year CAGR',
    difficulty: 'Beginner',
    xpReward: 120,
    summary:
      'Sales pay the bills, but profits build wealth. Learn to trace Operating Profit Margin (OPM), Net Profit, EPS, and 3-year Profit Growth.',
    parameters: [
      {
        name: 'Operating Profit Margin (OPM)',
        formula: 'Operating Profit ÷ Sales × 100',
        idealRange: 'Expanding or stable > 15%',
        meaning: 'Shows pricing power and cost control in the core business before interest and taxes.',
      },
      {
        name: 'Net Profit (PAT)',
        formula: 'Revenue − All Costs − Tax',
        idealRange: 'Consistent positive trend',
        meaning: 'Bottom-line profit available to shareholders after every expense including statutory corporate tax.',
      },
      {
        name: 'Profit Growth 3Y',
        formula: '3-Year Net Profit CAGR (%)',
        idealRange: '> Sales Growth (operating leverage)',
        meaning: 'When profits grow faster than sales, margins are expanding—classic compounding fuel.',
      },
    ],
    exampleColumns: ['Net Profit', 'OPM %', 'Profit 3Y CAGR', 'EPS (₹)'],
    examples: [
      {
        symbol: 'TCS',
        name: 'Tata Consultancy Services',
        sector: 'IT Services',
        note: 'High-margin cash-generating earnings profile.',
        metrics: { 'Net Profit': '₹48,500 Cr', 'OPM %': '26.4%', 'Profit 3Y CAGR': '11.2%', 'EPS (₹)': '₹134.1' },
      },
      {
        symbol: 'SUNPHARMA',
        name: 'Sun Pharma',
        sector: 'Pharma',
        note: 'Specialty drugs lifting OPM & profit growth.',
        metrics: { 'Net Profit': '₹11,400 Cr', 'OPM %': '27.8%', 'Profit 3Y CAGR': '21.6%', 'EPS (₹)': '₹47.5' },
      },
      {
        symbol: 'BEL',
        name: 'Bharat Electronics',
        sector: 'Defence',
        note: 'Strong operating leverage from defence indigenisation.',
        metrics: { 'Net Profit': '₹4,900 Cr', 'OPM %': '26.1%', 'Profit 3Y CAGR': '26.8%', 'EPS (₹)': '₹6.7' },
      },
    ],
    challenges: [
      {
        id: 'l2-c1',
        prompt: 'Which company exhibits genuine operating leverage (profits compounding faster than sales)?',
        hint: 'Look for Profit 3Y CAGR exceeding Sales 3Y CAGR with rising OPM.',
        options: [
          {
            symbol: 'VOLT-LOG',
            name: 'Logistics Express',
            sector: 'Logistics',
            note: 'Heavy fuel cost drag.',
            metrics: { 'Sales 3Y CAGR': '18.0%', 'Profit 3Y CAGR': '6.2%', 'OPM %': '9.1%', 'EPS (₹)': '₹12.4' },
          },
          {
            symbol: 'PREC-MED',
            name: 'Precision Hospitals',
            sector: 'Healthcare',
            note: 'Higher bed occupancy lifts margins.',
            metrics: { 'Sales 3Y CAGR': '17.5%', 'Profit 3Y CAGR': '27.4%', 'OPM %': '26.8%', 'EPS (₹)': '₹16.8' },
          },
          {
            symbol: 'DISC-APP',
            name: 'Discount Retailer',
            sector: 'Retail',
            note: 'Heavy promotions compressing margin.',
            metrics: { 'Sales 3Y CAGR': '22.0%', 'Profit 3Y CAGR': '3.5%', 'OPM %': '5.4%', 'EPS (₹)': '₹8.2' },
          },
        ],
        correctIndex: 1,
        explanation: 'PREC-MED converts 17.5% sales growth into 27.4% profit growth with a healthy 26.8% OPM—textbook operating leverage.',
      },
      {
        id: 'l2-c2',
        prompt: 'Spot the "Other Income Illusion": which stock’s Net Profit growth may NOT be repeatable from core operations?',
        hint: 'Healthy profit growth should be backed by Operating Profit growth, not one-off asset sales.',
        options: [
          {
            symbol: 'ONE-OFF',
            name: 'Legacy Textile Co.',
            sector: 'Textiles',
            note: 'Sold surplus land this year.',
            metrics: { 'Sales Growth': '2.1%', 'OPM %': '7.0%', 'Reported PAT': '+84%', 'Other Income / PBT': '68%' },
          },
          {
            symbol: 'CORE-IND',
            name: 'Industrial Valves',
            sector: 'Manufacturing',
            note: 'Steady factory utilization.',
            metrics: { 'Sales Growth': '16.4%', 'OPM %': '21.5%', 'Reported PAT': '+20%', 'Other Income / PBT': '6%' },
          },
          {
            symbol: 'TECH-PRO',
            name: 'Cloud Engineering',
            sector: 'IT',
            note: 'Recurring client contracts.',
            metrics: { 'Sales Growth': '14.2%', 'OPM %': '24.0%', 'Reported PAT': '+16%', 'Other Income / PBT': '9%' },
          },
        ],
        correctIndex: 0,
        explanation: 'When Other Income accounts for 68% of Profit Before Tax, the headline +84% PAT jump comes from a one-time gain rather than repeatable core sales.',
      },
      {
        id: 'l2-c3',
        prompt: 'Which company offers the strongest earnings consistency over the last 3 years?',
        hint: 'Compare 3Y Profit CAGR and OPM stability.',
        options: [
          {
            symbol: 'BOOM-BUST',
            name: 'Sugar Processor',
            sector: 'Commodities',
            note: 'Swings wildly with regulation.',
            metrics: { 'Profit 3Y CAGR': '-4.5%', 'OPM %': '11.2%', 'EPS Growth 3Y': '-5.1%', 'Tax Rate': '25%' },
          },
          {
            symbol: 'COMPOUND',
            name: 'Specialty Exchange',
            sector: 'Finance',
            note: 'Scalable digital platform.',
            metrics: { 'Profit 3Y CAGR': '31.4%', 'OPM %': '58.0%', 'EPS Growth 3Y': '30.8%', 'Tax Rate': '25%' },
          },
          {
            symbol: 'STAGNANT',
            name: 'Legacy Utility',
            sector: 'Utilities',
            note: 'Regulated flat return.',
            metrics: { 'Profit 3Y CAGR': '4.2%', 'OPM %': '22.0%', 'EPS Growth 3Y': '3.9%', 'Tax Rate': '24%' },
          },
        ],
        correctIndex: 1,
        explanation: 'COMPOUND delivers a 31.4% 3Y Profit CAGR with matching EPS growth (30.8%) and a massive 58% operating margin.',
      },
    ],
  },
  {
    id: 3,
    title: 'Valuation Multiples (P/E, P/B, PEG)',
    difficulty: 'Intermediate',
    xpReward: 150,
    summary:
      'A great business bought at an extreme price can still deliver poor returns. Compare P/E vs Industry P/E, Price-to-Book, and Peter Lynch’s PEG Ratio.',
    parameters: [
      {
        name: 'Stock P/E vs Industry P/E',
        formula: 'Share Price ÷ EPS',
        idealRange: 'Lower than or justified vs peers',
        meaning: 'How many years of current earnings the market pays today. Always compare within the same sector.',
      },
      {
        name: 'Price / Book (P/B)',
        formula: 'Market Cap ÷ Net Worth',
        idealRange: '< 3× for banks/asset-heavy firms',
        meaning: 'Crucial for banks and NBFCs (HDFC Bank, ICICI, SBI) where loan books sit on the balance sheet.',
      },
      {
        name: 'PEG Ratio',
        formula: 'P/E ÷ EPS Growth %',
        idealRange: '< 1.0–1.5 attractive GARP zone',
        meaning: 'Growth At a Reasonable Price—adjusts a P/E multiple for how fast profits are actually growing.',
      },
    ],
    exampleColumns: ['Stock P/E', 'Industry P/E', 'P/B Ratio', 'PEG Ratio'],
    examples: [
      {
        symbol: 'ICICIBANK',
        name: 'ICICI Bank',
        sector: 'Banking',
        note: 'High-quality private bank valued sensibly on P/B.',
        metrics: { 'Stock P/E': '18.2x', 'Industry P/E': '15.8x', 'P/B Ratio': '2.9x', 'PEG Ratio': '0.95' },
      },
      {
        symbol: 'INFY',
        name: 'Infosys',
        sector: 'IT Services',
        note: 'Reasonable multiple relative to global IT peers.',
        metrics: { 'Stock P/E': '24.6x', 'Industry P/E': '27.4x', 'P/B Ratio': '7.4x', 'PEG Ratio': '2.10' },
      },
      {
        symbol: 'VBL',
        name: 'Varun Beverages',
        sector: 'FMCG',
        note: 'Rich P/E partially justified by strong EPS compounding.',
        metrics: { 'Stock P/E': '58.0x', 'Industry P/E': '46.5x', 'P/B Ratio': '14.2x', 'PEG Ratio': '1.65' },
      },
    ],
    challenges: [
      {
        id: 'l3-c1',
        prompt: 'Apply Growth At a Reasonable Price (GARP). Which stock has the most attractive PEG ratio?',
        hint: 'Calculate P/E divided by 3Y Profit Growth %—lower is better.',
        options: [
          {
            symbol: 'GARP-A',
            name: 'Fast Auto Ancillary',
            sector: 'Auto Parts',
            note: 'Steady order wins.',
            metrics: { 'Stock P/E': '22.0x', 'Industry P/E': '26.0x', 'Profit 3Y CAGR': '25.0%', 'PEG Ratio': '0.88' },
          },
          {
            symbol: 'EXP-B',
            name: 'Slow Consumer Giant',
            sector: 'FMCG',
            note: 'Loved for safety.',
            metrics: { 'Stock P/E': '54.0x', 'Industry P/E': '48.0x', 'Profit 3Y CAGR': '8.0%', 'PEG Ratio': '6.75' },
          },
          {
            symbol: 'RICH-C',
            name: 'High-Beta Software',
            sector: 'IT',
            note: 'Momentum favourite.',
            metrics: { 'Stock P/E': '78.0x', 'Industry P/E': '35.0x', 'Profit 3Y CAGR': '28.0%', 'PEG Ratio': '2.79' },
          },
        ],
        correctIndex: 0,
        explanation: 'GARP-A trades below industry P/E (22× vs 26×) while growing profits at 25%, producing a compelling PEG of 0.88 (< 1.0).',
      },
      {
        id: 'l3-c2',
        prompt: 'For evaluating a Bank like HDFC Bank or SBI, which valuation pair matters most?',
        hint: 'Raw materials and operating margins work differently for lenders.',
        options: [
          {
            symbol: 'PB-ROE',
            name: 'P/B Ratio + ROE %',
            sector: 'Banking Lens',
            note: 'Book value & return power.',
            metrics: { Primary: 'Price / Book', Quality: 'ROE & Net NPA', Secondary: 'Stock P/E' },
          },
          {
            symbol: 'EV-EB',
            name: 'EV / EBITDA + Inventory Days',
            sector: 'Manufacturing Lens',
            note: 'Money is a bank’s raw material.',
            metrics: { Primary: 'EV/EBITDA', Quality: 'Inventory turns', Secondary: 'Sales/Assets' },
          },
          {
            symbol: 'PS-ONLY',
            name: 'Price / Sales Only',
            sector: 'Incomplete Lens',
            note: 'Ignores loan quality completely.',
            metrics: { Primary: 'Price / Sales', Quality: 'None', Secondary: 'Market Cap' },
          },
        ],
        correctIndex: 0,
        explanation: 'Banks carry financial assets marked close to fair value. Combining Price-to-Book (P/B) with Return on Equity (ROE) and asset quality (GNPA/NNPA) is the industry gold standard.',
      },
      {
        id: 'l3-c3',
        prompt: 'Which low-P/E stock is likely a classic "Value Trap" rather than a bargain?',
        hint: 'Low P/E combined with shrinking earnings often looks cheap right before EPS collapses.',
        options: [
          {
            symbol: 'CHEAP-TRAP',
            name: 'Legacy Print Media',
            sector: 'Media',
            note: 'Trades at 6× P/E.',
            metrics: { 'Stock P/E': '6.2x', 'Industry P/E': '18.0x', 'Profit 3Y CAGR': '-19.4%', 'PEG Ratio': 'Negative' },
          },
          {
            symbol: 'QUALITY-PSU',
            name: 'Power Grid Leader',
            sector: 'Utilities',
            note: 'Regulated annuity returns.',
            metrics: { 'Stock P/E': '17.4x', 'Industry P/E': '19.5x', 'Profit 3Y CAGR': '9.8%', 'PEG Ratio': '1.78' },
          },
          {
            symbol: 'TURN-BANK',
            name: 'Improving PSU Bank',
            sector: 'Banking',
            note: 'Falling NPAs.',
            metrics: { 'Stock P/E': '9.8x', 'Industry P/E': '13.5x', 'Profit 3Y CAGR': '28.5%', 'PEG Ratio': '0.34' },
          },
        ],
        correctIndex: 0,
        explanation: 'A 6.2× P/E looks tempting until you see −19.4% 3Y profit contraction—future EPS keeps falling, pushing the real P/E higher.',
      },
    ],
  },
  {
    id: 4,
    title: 'Capital Efficiency (ROE & ROCE)',
    difficulty: 'Intermediate',
    xpReward: 175,
    summary:
      'ROE and ROCE belong at the top of every quality checklist. Learn how efficiently a management team turns every ₹100 of capital into pre-tax and post-tax returns.',
    parameters: [
      {
        name: 'ROE (Return on Equity)',
        formula: 'Net Profit ÷ Shareholders’ Equity',
        idealRange: '> 15% consistent',
        meaning: 'Return earned on shareholders’ own money. Watch out: heavy debt can artificially inflate ROE.',
      },
      {
        name: 'ROCE (Return on Capital Employed)',
        formula: 'EBIT ÷ (Equity + Debt)',
        idealRange: '> 18% (well above cost of capital)',
        meaning: 'True operational efficiency before financing leverage—the single favourite ratio of long-term compounders.',
      },
      {
        name: 'ROE − ROCE Gap',
        formula: 'Compare ROE vs post-tax ROCE',
        idealRange: 'Small gap (< 5%)',
        meaning: 'If ROE towers far above ROCE, the company is relying heavily on borrowed debt to boost shareholder returns.',
      },
    ],
    exampleColumns: ['ROE %', 'ROCE %', 'OPM %', 'ROCE 5Y Avg'],
    examples: [
      {
        symbol: 'HINDUNILVR',
        name: 'Hindustan Unilever',
        sector: 'FMCG',
        note: 'Classic negative-working-capital asset-light return profile.',
        metrics: { 'ROE %': '20.4%', 'ROCE %': '27.8%', 'OPM %': '23.6%', 'ROCE 5Y Avg': '26.5%' },
      },
      {
        symbol: 'TITAN',
        name: 'Titan Company',
        sector: 'Consumer',
        note: 'High brand turn produces strong capital efficiency.',
        metrics: { 'ROE %': '29.2%', 'ROCE %': '21.8%', 'OPM %': '10.6%', 'ROCE 5Y Avg': '22.4%' },
      },
      {
        symbol: 'BAJAJ-AUTO',
        name: 'Bajaj Auto',
        sector: 'Auto',
        note: 'Strong export mix lifts ROCE above 30%.',
        metrics: { 'ROE %': '28.5%', 'ROCE %': '36.2%', 'OPM %': '20.2%', 'ROCE 5Y Avg': '29.8%' },
      },
    ],
    challenges: [
      {
        id: 'l4-c1',
        prompt: 'Which business generates superior return on total capital without masking weakness through leverage?',
        hint: 'Check ROCE first, then verify ROE isn’t artificially inflated far above ROCE.',
        options: [
          {
            symbol: 'LEV-BOOST',
            name: 'Leveraged Infra',
            sector: 'Infra',
            note: 'Heavy debt raises ROE.',
            metrics: { 'ROE %': '24.0%', 'ROCE %': '8.2%', 'Debt / Equity': '3.4x', 'OPM %': '14.0%' },
          },
          {
            symbol: 'CLEAN-CAP',
            name: 'Asset-Light Diagnostics',
            sector: 'Healthcare',
            note: 'Virtually debt-free.',
            metrics: { 'ROE %': '23.5%', 'ROCE %': '31.2%', 'Debt / Equity': '0.02x', 'OPM %': '28.4%' },
          },
          {
            symbol: 'CAP-HEAVY',
            name: 'Commodity Maker',
            sector: 'Materials',
            note: 'Heavy plant capex.',
            metrics: { 'ROE %': '9.4%', 'ROCE %': '10.1%', 'Debt / Equity': '0.8x', 'OPM %': '11.5%' },
          },
        ],
        correctIndex: 1,
        explanation: 'CLEAN-CAP earns 31.2% ROCE with essentially zero debt (0.02× D/E). LEV-BOOST’s 24% ROE is dangerously manufactured by 3.4× debt while its core assets earn only 8.2%.',
      },
      {
        id: 'l4-c2',
        prompt: 'A stock grows revenue 25% yearly, but ROCE is only 6.5% (below India’s ~10–12% cost of capital). What happens over time?',
        hint: 'Ask whether each new rupee invested earns more than its financing cost.',
        options: [
          {
            symbol: 'DESTROY',
            name: 'Value is destroyed',
            sector: 'Capital Theory',
            note: 'Growth needs constant dilution.',
            metrics: { ROCE: '6.5%', 'Cost of Capital': '11.5%', Spread: '-5.0%' },
          },
          {
            symbol: 'COMPOUND',
            name: 'Intrinsic value doubles quickly',
            sector: 'Capital Theory',
            note: 'Only true if ROCE > WACC.',
            metrics: { ROCE: '6.5%', 'Cost of Capital': '11.5%', Spread: '-5.0%' },
          },
          {
            symbol: 'TAXFREE',
            name: 'It pays zero STCG tax',
            sector: 'Taxation',
            note: 'Unrelated to ROCE.',
            metrics: { ROCE: '6.5%', 'STCG Tax': '20% flat', Spread: 'N/A' },
          },
        ],
        correctIndex: 0,
        explanation: 'Growing below your cost of capital burns intrinsic value—every expansion project returns less than it costs to fund.',
      },
      {
        id: 'l4-c3',
        prompt: 'Between these two high-ROE IT firms, which shows the stronger multi-year operational consistency?',
        hint: 'Compare 5-year average ROCE against single-year ROCE.',
        options: [
          {
            symbol: 'SPIKE-IT',
            name: 'One-Year Spike Co.',
            sector: 'IT',
            note: 'Big one-time deal.',
            metrics: { 'ROE %': '28.0%', 'ROCE %': '32.0%', 'ROCE 5Y Avg': '12.4%', 'OPM %': '21.0%' },
          },
          {
            symbol: 'STEADY-IT',
            name: 'Enterprise Cloud Co.',
            sector: 'IT',
            note: 'Consistent compounder.',
            metrics: { 'ROE %': '27.2%', 'ROCE %': '33.8%', 'ROCE 5Y Avg': '32.1%', 'OPM %': '25.8%' },
          },
          {
            symbol: 'SLIM-IT',
            name: 'Staffing Vendor',
            sector: 'IT',
            note: 'Low pricing power.',
            metrics: { 'ROE %': '14.1%', 'ROCE %': '15.2%', 'ROCE 5Y Avg': '13.8%', 'OPM %': '7.4%' },
          },
        ],
        correctIndex: 1,
        explanation: 'STEADY-IT keeps 5Y average ROCE right near its current 33.8% peak, proving durable competitive advantage rather than a temporary blip.',
      },
    ],
  },
  {
    id: 5,
    title: 'Debt, Solvency & Crash Survival',
    difficulty: 'Advanced',
    xpReward: 200,
    summary:
      'Debt magnifies upside during bull markets and crushes equity holders during crashes like 2008 and 2020. Master Balance Sheet safety ratios.',
    parameters: [
      {
        name: 'Debt / Equity (D/E)',
        formula: 'Total Borrowings ÷ Shareholders’ Equity',
        idealRange: '< 0.5× (non-financials)',
        meaning: 'Measures financial leverage. High-D/E firms lose pricing flexibility when interest rates spike.',
      },
      {
        name: 'Interest Coverage Ratio',
        formula: 'EBIT ÷ Interest Expense',
        idealRange: '> 4.0× safe · < 1.5× danger',
        meaning: 'How many times over operating profits can pay annual debt interest.',
      },
      {
        name: 'Current Ratio',
        formula: 'Current Assets ÷ Current Liabilities',
        idealRange: '1.2× – 2.5× healthy liquidity',
        meaning: 'Ability to meet short-term bills over the next 12 months without emergency borrowing.',
      },
    ],
    exampleColumns: ['Debt / Equity', 'Interest Cov.', 'Current Ratio', 'Cash Reserves'],
    examples: [
      {
        symbol: 'MARUTI',
        name: 'Maruti Suzuki',
        sector: 'Auto',
        note: 'Fortress balance sheet with massive net cash.',
        metrics: { 'Debt / Equity': '0.01x', 'Interest Cov.': '92.0x', 'Current Ratio': '1.35x', 'Cash Reserves': '₹46,000 Cr' },
      },
      {
        symbol: 'ITC',
        name: 'ITC Ltd',
        sector: 'FMCG',
        note: 'Virtually zero debt & abundant liquidity.',
        metrics: { 'Debt / Equity': '0.00x', 'Interest Cov.': '480.0x', 'Current Ratio': '2.40x', 'Cash Reserves': '₹31,000 Cr' },
      },
      {
        symbol: 'DRREDDY',
        name: "Dr. Reddy's Labs",
        sector: 'Pharma',
        note: 'Conservative debt buffer for R&D cycles.',
        metrics: { 'Debt / Equity': '0.07x', 'Interest Cov.': '34.5x', 'Current Ratio': '2.15x', 'Cash Reserves': '₹6,800 Cr' },
      },
    ],
    challenges: [
      {
        id: 'l5-c1',
        prompt: 'If RBI raises repo rates by +200 bps, which company faces immediate debt-servicing distress?',
        hint: 'Focus on Interest Coverage below 2.0× paired with high Debt/Equity.',
        options: [
          {
            symbol: 'SAFE-CO',
            name: 'Precision Bearings',
            sector: 'Industrial',
            note: 'Self-funded expansion.',
            metrics: { 'Debt / Equity': '0.12x', 'Interest Cov.': '24.0x', 'Current Ratio': '2.1x', 'ROE %': '19.5%' },
          },
          {
            symbol: 'STRESS-CO',
            name: 'Aggressive Builders',
            sector: 'Real Estate',
            note: 'Floating-rate debt heavy.',
            metrics: { 'Debt / Equity': '2.85x', 'Interest Cov.': '1.25x', 'Current Ratio': '0.82x', 'ROE %': '11.2%' },
          },
          {
            symbol: 'MOD-CO',
            name: 'Cable Manufacturer',
            sector: 'Electricals',
            note: 'Manageable capex loan.',
            metrics: { 'Debt / Equity': '0.42x', 'Interest Cov.': '8.4x', 'Current Ratio': '1.65x', 'ROE %': '20.1%' },
          },
        ],
        correctIndex: 1,
        explanation: 'STRESS-CO barely covers interest (1.25×) and holds fewer short-term assets than liabilities (0.82× Current Ratio). Higher rates can wipe out profits.',
      },
      {
        id: 'l5-c2',
        prompt: 'Which firm is best positioned to survive a sudden 6-month revenue freeze like March 2020?',
        hint: 'Look for high liquidity, negligible debt, and strong interest coverage.',
        options: [
          {
            symbol: 'CASH-KING',
            name: 'Diagnostics Chain',
            sector: 'Healthcare',
            note: 'Net cash positive.',
            metrics: { 'Debt / Equity': '0.02x', 'Interest Cov.': '65.0x', 'Current Ratio': '3.1x', 'Cash % MCap': '9%' },
          },
          {
            symbol: 'AIR-MAX',
            name: 'Lease-Heavy Airline',
            sector: 'Aviation',
            note: 'High fixed lease costs.',
            metrics: { 'Debt / Equity': '4.20x', 'Interest Cov.': '1.6x', 'Current Ratio': '0.68x', 'Cash % MCap': '3%' },
          },
          {
            symbol: 'MALL-DEBT',
            name: 'Leveraged Mall Co.',
            sector: 'Real Estate',
            note: 'Rent deferrals hit cash.',
            metrics: { 'Debt / Equity': '1.90x', 'Interest Cov.': '1.8x', 'Current Ratio': '0.91x', 'Cash % MCap': '2%' },
          },
        ],
        correctIndex: 0,
        explanation: 'CASH-KING combines 0.02× D/E with a 3.1× Current Ratio and 9% of its market cap sitting in cash—giving it years of runway during a crisis.',
      },
      {
        id: 'l5-c3',
        prompt: 'A company cuts Debt/Equity from 1.2× to 0.3× in 3 years using internal profits (no equity dilution). What typically happens next?',
        hint: 'Lower debt lowers interest expense and frees up Profit Before Tax.',
        options: [
          {
            symbol: 'RE-RATE',
            name: 'Lower interest boosts PAT & valuation',
            sector: 'De-leveraging',
            note: 'Classic turnaround tailwind.',
            metrics: { 'Interest Saved': 'High', 'Risk Premium': 'Drops', 'EPS Impact': 'Positive' },
          },
          {
            symbol: 'BANKRUPT',
            name: 'Immediate solvency crisis',
            sector: 'Risk',
            note: 'Opposite of de-leveraging.',
            metrics: { 'Interest Saved': 'None', 'Risk Premium': 'Spikes', 'EPS Impact': 'Negative' },
          },
          {
            symbol: 'ZERO-TAX',
            name: 'Eliminates LTCG completely',
            sector: 'Taxation',
            note: 'LTCG above ₹1.25L is 12.5%.',
            metrics: { 'Interest Saved': 'High', 'LTCG Rule': '12.5% > ₹1.25L', 'EPS Impact': 'Positive' },
          },
        ],
        correctIndex: 0,
        explanation: 'Organic de-leveraging lifts EPS via lower interest cost and frequently sparks a P/E re-rating as bankruptcy risk vanishes.',
      },
    ],
  },
  {
    id: 6,
    title: 'Cash Flow Quality & Dividends',
    difficulty: 'Advanced',
    xpReward: 225,
    summary:
      'Profits on the income statement are accounting opinions; Operating Cash Flow (CFO) is real cash hitting the bank account.',
    parameters: [
      {
        name: 'CFO / EBITDA (%)',
        formula: 'Cash from Operations ÷ EBITDA',
        idealRange: '> 70–80% cash conversion',
        meaning: 'Verifies that reported operating profits are actually collected in cash rather than stuck in unpaid receivables.',
      },
      {
        name: 'Free Cash Flow (FCF)',
        formula: 'Operating Cash Flow − Capex',
        idealRange: 'Positive & growing over 3–5Y',
        meaning: 'Surplus cash left to pay dividends, buy back shares, or repay debt after sustaining factories.',
      },
      {
        name: 'Cash Conversion Cycle',
        formula: 'Inventory + Receivable − Payable Days',
        idealRange: 'Shrinking or negative',
        meaning: 'Shorter cycles free cash; lengthening receivable days often warn of channel stuffing.',
      },
    ],
    exampleColumns: ['CFO / EBITDA', 'FCF (TTM)', 'Conv. Cycle', 'Div. Yield'],
    examples: [
      {
        symbol: 'COALINDIA',
        name: 'Coal India',
        sector: 'Energy',
        note: 'High free cash generation supporting generous yield.',
        metrics: { 'CFO / EBITDA': '94%', 'FCF (TTM)': '₹26,500 Cr', 'Conv. Cycle': '14 days', 'Div. Yield': '5.8%' },
      },
      {
        symbol: 'DMART',
        name: 'Avenue Supermarts',
        sector: 'Retail',
        note: 'Fast cash grocery turns keep working capital tight.',
        metrics: { 'CFO / EBITDA': '78%', 'FCF (TTM)': '₹1,450 Cr', 'Conv. Cycle': '22 days', 'Div. Yield': '0.0%' },
      },
      {
        symbol: 'HCLTECH',
        name: 'HCL Technologies',
        sector: 'IT Services',
        note: 'Strong recurring cash conversion & dividend payout.',
        metrics: { 'CFO / EBITDA': '91%', 'FCF (TTM)': '₹20,800 Cr', 'Conv. Cycle': '48 days', 'Div. Yield': '3.4%' },
      },
    ],
    challenges: [
      {
        id: 'l6-c1',
        prompt: 'Which company exhibits the cleanest "Earnings-to-Cash" quality?',
        hint: 'Avoid firms showing booming accounting profits with weak CFO/EBITDA and rising receivable days.',
        options: [
          {
            symbol: 'PAPER-PAT',
            name: 'Infra EPC Contractor',
            sector: 'Construction',
            note: 'Customers delay paying invoices.',
            metrics: { 'Net Profit': '₹820 Cr', 'CFO / EBITDA': '24%', 'FCF (TTM)': '-₹410 Cr', 'Receivable Days': '178 days' },
          },
          {
            symbol: 'REAL-CASH',
            name: 'Industrial Automation',
            sector: 'Engineering',
            note: 'Advance deposits from clients.',
            metrics: { 'Net Profit': '₹790 Cr', 'CFO / EBITDA': '89%', 'FCF (TTM)': '₹680 Cr', 'Receivable Days': '42 days' },
          },
          {
            symbol: 'Bloat-CO',
            name: 'Wholesale Distributor',
            sector: 'Trading',
            note: 'Inventory piling up unsold.',
            metrics: { 'Net Profit': '₹640 Cr', 'CFO / EBITDA': '31%', 'FCF (TTM)': '-₹190 Cr', 'Receivable Days': '112 days' },
          },
        ],
        correctIndex: 1,
        explanation: 'REAL-CASH converts 89% of EBITDA into real cash with ₹680 Cr Free Cash Flow and disciplined 42-day receivables.',
      },
      {
        id: 'l6-c2',
        prompt: 'Which high Dividend Yield stock is actually sustainable?',
        hint: 'Dividends must be covered by Free Cash Flow, not financed with fresh debt.',
        options: [
          {
            symbol: 'DEBT-DIV',
            name: 'Borrowed Payout Co.',
            sector: 'Utilities',
            note: 'Pays dividend with new loans.',
            metrics: { 'Div. Yield': '8.2%', 'Payout Ratio': '142%', 'FCF / Dividend': '0.45x', 'Debt Trend': 'Rising' },
          },
          {
            symbol: 'CASH-DIV',
            name: 'Software Services Co.',
            sector: 'IT',
            note: 'Conservative cash-backed payout.',
            metrics: { 'Div. Yield': '3.8%', 'Payout Ratio': '62%', 'FCF / Dividend': '1.65x', 'Debt Trend': 'Zero Debt' },
          },
          {
            symbol: 'CYCL-DIV',
            name: 'Peak Metal Co.',
            sector: 'Metals',
            note: 'Yield spiked after price peak.',
            metrics: { 'Div. Yield': '7.4%', 'Payout Ratio': '95%', 'FCF / Dividend': '0.70x', 'Debt Trend': 'Flat' },
          },
        ],
        correctIndex: 1,
        explanation: 'CASH-DIV covers its 3.8% dividend 1.65× over with genuine Free Cash Flow and holds zero debt. An 8.2% yield paid out of loans is a dividend trap.',
      },
      {
        id: 'l6-c3',
        prompt: 'Receivable days jump from 45 days to 135 days in 1 year while sales rise 30%. What red flag should you investigate?',
        hint: 'Booked sales might not actually be collected.',
        options: [
          {
            symbol: 'STUFF',
            name: 'Aggressive revenue booking / channel stuffing',
            sector: 'Forensic Check',
            note: 'Verify CFO vs PAT immediately.',
            metrics: { 'Receivables Jump': '3x', 'Sales Jump': '+30%', 'Risk Level': 'High' },
          },
          {
            symbol: 'BONUS',
            name: 'Pending 1:1 bonus share issue',
            sector: 'Corporate Action',
            note: 'Unrelated to receivables.',
            metrics: { 'Receivables Jump': '3x', 'Impact': 'Neutral', 'Risk Level': 'Low' },
          },
          {
            symbol: 'SUPER',
            name: 'Faster customer cash collection',
            sector: 'Cash Flow',
            note: 'Faster collection lowers days.',
            metrics: { 'Receivables Jump': '3x', 'Impact': 'Positive', 'Risk Level': 'Low' },
          },
        ],
        correctIndex: 0,
        explanation: 'Receivables ballooning 3× faster than sales is a classic forensic warning sign of forced billing, weak customer credit, or uncollectible revenue.',
      },
    ],
  },
  {
    id: 7,
    title: 'Shareholding, Pledging & Governance',
    difficulty: 'Advanced',
    xpReward: 250,
    summary:
      'Track quarterly Shareholding Patterns closely: Promoter Holding, Pledged Shares %, Institutional Accumulation (FII + DII), and Equity Dilution.',
    parameters: [
      {
        name: 'Promoter Holding & Trend',
        formula: 'Founder / Group % Ownership',
        idealRange: 'Stable > 40% (or rising)',
        meaning: 'Skin in the game aligns founders with minority shareholders; repeated steady selling demands scrutiny.',
      },
      {
        name: 'Promoter Pledged %',
        formula: 'Pledged Shares ÷ Promoter Shares',
        idealRange: '0% ideal · > 20% caution',
        meaning: 'During market crashes, lenders forcibly dump pledged shares, triggering devastating downward spirals.',
      },
      {
        name: 'FII + DII Accumulation',
        formula: 'Foreign + Domestic Institutional %',
        idealRange: 'Steady multi-quarter rise',
        meaning: 'Tracks smart-money institutional conviction moving in or out of retail hands.',
      },
    ],
    exampleColumns: ['Promoter %', 'Pledged %', 'FII + DII %', 'Equity Dilution 3Y'],
    examples: [
      {
        symbol: 'TCS',
        name: 'Tata Consultancy Services',
        sector: 'IT Services',
        note: 'High promoter stability with zero pledging.',
        metrics: { 'Promoter %': '71.8%', 'Pledged %': '0.0%', 'FII + DII %': '23.4%', 'Equity Dilution 3Y': '-0.9% (Buyback)' },
      },
      {
        symbol: 'MAXHEALTH',
        name: 'Max Healthcare',
        sector: 'Healthcare',
        note: 'Heavy institutional ownership supporting growth.',
        metrics: { 'Promoter %': '23.8%', 'Pledged %': '0.0%', 'FII + DII %': '68.1%', 'Equity Dilution 3Y': '0.2%' },
      },
      {
        symbol: 'HAL',
        name: 'Hindustan Aeronautics',
        sector: 'Defence',
        note: 'Sovereign promoter anchor with rising DII share.',
        metrics: { 'Promoter %': '71.6%', 'Pledged %': '0.0%', 'FII + DII %': '19.8%', 'Equity Dilution 3Y': '0.0%' },
      },
    ],
    challenges: [
      {
        id: 'l7-c1',
        prompt: 'Which governance red flag is most dangerous during a sharp 30% market crash?',
        hint: 'Think about automatic margin calls executed by banks.',
        options: [
          {
            symbol: 'PLEDGE-RISK',
            name: 'Promoter Pledged % at 64%',
            sector: 'Governance',
            note: 'Margin-call cascade risk.',
            metrics: { 'Promoter %': '52%', 'Pledged %': '64%', 'FII Trend': 'Selling', 'D/E': '1.6x' },
          },
          {
            symbol: 'CLEAN-BUYBACK',
            name: 'Promoter 58%, 0% Pledge, Buyback',
            sector: 'Governance',
            note: 'Shareholder friendly.',
            metrics: { 'Promoter %': '58%', 'Pledged %': '0%', 'FII Trend': 'Accumulating', 'D/E': '0.1x' },
          },
          {
            symbol: 'INST-OWNED',
            name: 'Professionally Run Bank, 0% Pledge',
            sector: 'Governance',
            note: 'Common in HDFC/ICICI.',
            metrics: { 'Promoter %': '0% (Diffused)', 'Pledged %': '0%', 'FII Trend': 'Stable 74%', 'D/E': 'Bank' },
          },
        ],
        correctIndex: 0,
        explanation: 'A 64% promoter pledge means banks can liquidate promoter shares automatically during a crash, causing forced lower circuits unrelated to fundamentals.',
      },
      {
        id: 'l7-c2',
        prompt: 'Which stock shows clear "Strong-Hands Accumulation" across the last 4 quarters?',
        hint: 'Public retail share shrinks as FII + DII + Promoters quietly absorb float.',
        options: [
          {
            symbol: 'WEAK-HANDS',
            name: 'Retail Favourite Microcap',
            sector: 'Momentum',
            note: 'Institutions exiting into hype.',
            metrics: { 'Promoter Δ': '-6.2%', 'FII+DII Δ': '-5.4%', 'Public Retail Δ': '+11.6%', 'Pledged %': '14%' },
          },
          {
            symbol: 'STRONG-HANDS',
            name: 'Precision Electronics',
            sector: 'EMS',
            note: 'Institutional discovery phase.',
            metrics: { 'Promoter Δ': '+0.4%', 'FII+DII Δ': '+7.8%', 'Public Retail Δ': '-8.2%', 'Pledged %': '0%' },
          },
          {
            symbol: 'DILUTER',
            name: 'Frequent QIP Issuer',
            sector: 'Smallcap',
            note: 'Equity keeps expanding.',
            metrics: { 'Promoter Δ': '-8.5%', 'FII+DII Δ': '+1.0%', 'Share Count 3Y': '+42%', 'Pledged %': '4%' },
          },
        ],
        correctIndex: 1,
        explanation: 'STRONG-HANDS sees both promoter (+0.4%) and institutional (+7.8%) stakes climbing with zero pledging while retail float shrinks—strong conviction.',
      },
      {
        id: 'l7-c3',
        prompt: 'A company doubles its Net Profit in 3 years, yet share count doubled via share dilutions. What happened to your EPS?',
        hint: 'EPS = Net Profit ÷ Total Shares.',
        options: [
          {
            symbol: 'FLAT-EPS',
            name: 'EPS stayed completely flat (0% growth)',
            sector: 'Equity Dilution',
            note: 'Always check share count.',
            metrics: { 'Profit Growth': '+100%', 'Share Dilution': '+100%', 'Net EPS Growth': '0%' },
          },
          {
            symbol: 'DOUBLE-EPS',
            name: 'EPS doubled (+100%)',
            sector: 'Equity Dilution',
            note: 'Only true if shares stayed flat.',
            metrics: { 'Profit Growth': '+100%', 'Share Dilution': '+100%', 'Net EPS Growth': '0%' },
          },
          {
            symbol: 'QUAD-EPS',
            name: 'EPS quadrupled (+300%)',
            sector: 'Equity Dilution',
            note: 'Incorrect math.',
            metrics: { 'Profit Growth': '+100%', 'Share Dilution': '+100%', 'Net EPS Growth': '0%' },
          },
        ],
        correctIndex: 0,
        explanation: '2× profit divided by 2× shares leaves EPS unchanged. Checking "Equity Capital" growth prevents falling for dilution traps.',
      },
    ],
  },
  {
    id: 8,
    title: 'Institutional Screening (Pro Synthesis)',
    difficulty: 'Master',
    xpReward: 350,
    summary:
      'Combine everything like an institutional fund manager: EV/EBITDA, Margin of Safety, Tax Rate normalization, Post-Tax Compounding, and multi-factor quality.',
    parameters: [
      {
        name: 'EV / EBITDA',
        formula: '(MCap + Debt − Cash) ÷ EBITDA',
        idealRange: '< 12–16× (sector dependent)',
        meaning: 'Superior to P/E for debt-heavy capital-intensive businesses because it prices both equity and debt buyers inherit.',
      },
      {
        name: 'Effective Tax Rate',
        formula: 'Tax Paid ÷ Profit Before Tax',
        idealRange: '~22–26% (Indian corporate norm)',
        meaning: 'Suspiciously low (< 10%) tax rates can flatter EPS temporarily until tax holidays expire.',
      },
      {
        name: 'Post-Tax Investor Return',
        formula: 'LTCG 12.5% (>₹1.25L) vs STCG 20%',
        idealRange: 'Hold compounders > 12 months',
        meaning: 'Holding a quality stock beyond 12 months saves 7.5% tax rate PLUS ₹1.25 L exemption and minimizes STT churn.',
      },
    ],
    exampleColumns: ['EV/EBITDA', 'ROCE 5Y', 'CFO/EBITDA', 'D/E · Pledge'],
    examples: [
      {
        symbol: 'INDIGO',
        name: 'InterGlobe Aviation',
        sector: 'Aviation',
        note: 'Dominant market share with strong operating cash generation.',
        metrics: { 'EV/EBITDA': '9.4x', 'ROCE 5Y': '22.6%', 'CFO/EBITDA': '88%', 'D/E · Pledge': 'Market Leader · 0%' },
      },
      {
        symbol: 'BSE',
        name: 'BSE Ltd',
        sector: 'Capital Markets',
        note: 'Added to NIFTY 50 in Sept 2026; high operating leverage.',
        metrics: { 'EV/EBITDA': '28.0x', 'ROCE 5Y': '34.2%', 'CFO/EBITDA': '93%', 'D/E · Pledge': '0.0x · 0%' },
      },
      {
        symbol: 'LT',
        name: 'Larsen & Toubro',
        sector: 'Infra / EPC',
        note: 'EV/EBITDA essential given infrastructure project debt.',
        metrics: { 'EV/EBITDA': '16.5x', 'ROCE 5Y': '15.8%', 'CFO/EBITDA': '76%', 'D/E · Pledge': '0.9x · 0%' },
      },
    ],
    challenges: [
      {
        id: 'l8-c1',
        prompt: 'Final Boss Screen: Pick the single best all-round multi-year compounder using EVERY fundamental pillar simultaneously.',
        hint: 'Check Sales/Profit CAGR, ROCE 5Y, Debt, Cash Flow conversion, Tax Rate, Pledging, and PEG together.',
        options: [
          {
            symbol: 'APEX-COMP',
            name: 'Quality Med-Tech Leader',
            sector: 'Healthcare Tech',
            note: 'Passes all 7 institutional gates.',
            metrics: { 'Profit 3Y': '24%', 'ROCE 5Y': '29%', 'EV/EBITDA': '14.2x', 'CFO/EBITDA': '87%', 'D/E · Pledge': '0.05x · 0%', 'Tax Rate': '25%' },
          },
          {
            symbol: 'MIRAGE-X',
            name: 'Flashy Conglomerate',
            sector: 'Mixed',
            note: 'Huge growth, shaky foundation.',
            metrics: { 'Profit 3Y': '39%', 'ROCE 5Y': '11%', 'EV/EBITDA': '38.0x', 'CFO/EBITDA': '34%', 'D/E · Pledge': '1.9x · 32%', 'Tax Rate': '4%' },
          },
          {
            symbol: 'SLEEPY-Y',
            name: 'Deep-Value Legacy Mill',
            sector: 'Textiles',
            note: 'Cheap multiple, shrinking moat.',
            metrics: { 'Profit 3Y': '-6%', 'ROCE 5Y': '8%', 'EV/EBITDA': '6.1x', 'CFO/EBITDA': '68%', 'D/E · Pledge': '0.4x · 0%', 'Tax Rate': '25%' },
          },
        ],
        correctIndex: 0,
        explanation: 'APEX-COMP combines 24% profit CAGR, 29% 5Y ROCE, 87% cash conversion, 14.2× EV/EBITDA, near-zero debt, 0% pledging, and a normal 25% corporate tax rate—every box checked.',
      },
      {
        id: 'l8-c2',
        prompt: 'You earn ₹2,00,000 capital gain on a stock. Compare tax owed if you sell at Month 11 (STCG) vs Month 13 (LTCG, first gain of FY).',
        hint: 'STCG is 20% flat. LTCG is 12.5% on gains above ₹1,25,000.',
        options: [
          {
            symbol: 'TAX-WIN',
            name: '₹40,000 STCG vs ₹9,375 LTCG (Save ₹30,625)',
            sector: 'Tax Alpha',
            note: '20% × ₹2L vs 12.5% × ₹75k.',
            metrics: { 'STCG (Mo 11)': '₹40,000', 'LTCG (Mo 13)': '₹9,375', 'Tax Saved': '₹30,625' },
          },
          {
            symbol: 'EQUAL',
            name: '₹25,000 tax in both cases',
            sector: 'Tax Alpha',
            note: 'Ignores Budget 2024/25 rules.',
            metrics: { 'STCG (Mo 11)': '₹25,000', 'LTCG (Mo 13)': '₹25,000', 'Tax Saved': '₹0' },
          },
          {
            symbol: 'HIGH-LT',
            name: '₹10,000 STCG vs ₹40,000 LTCG',
            sector: 'Tax Alpha',
            note: 'Rates are reversed.',
            metrics: { 'STCG (Mo 11)': '₹10,000', 'LTCG (Mo 13)': '₹40,000', 'Tax Saved': '-₹30,000' },
          },
        ],
        correctIndex: 0,
        explanation: 'At Month 11, STCG taxes 20% of ₹2,00,000 = ₹40,000. Waiting until Month 13 applies ₹1,25,000 exemption + 12.5% on the remaining ₹75,000 = ₹9,375—saving ₹30,625 legally!',
      },
      {
        id: 'l8-c3',
        prompt: 'Two peers both trade at 15× P/E and earn ₹100 Cr EBITDA. Peer A has ₹0 debt & ₹200 Cr cash; Peer B has ₹800 Cr debt. Which has the lower EV/EBITDA?',
        hint: 'EV = Market Cap + Debt − Cash.',
        options: [
          {
            symbol: 'PEER-A',
            name: 'Peer A (Net Cash firm)',
            sector: 'EV Valuation',
            note: 'Cash reduces enterprise price.',
            metrics: { 'Net Debt': '-₹200 Cr', 'EV Impact': 'Cheaper', 'P/E': '15.0x' },
          },
          {
            symbol: 'PEER-B',
            name: 'Peer B (Debt-laden firm)',
            sector: 'EV Valuation',
            note: 'Buyer inherits ₹800 Cr debt.',
            metrics: { 'Net Debt': '+₹800 Cr', 'EV Impact': '₹1,000 Cr pricier', 'P/E': '15.0x' },
          },
          {
            symbol: 'SAME',
            name: 'Identical EV/EBITDA',
            sector: 'EV Valuation',
            note: 'EV explicitly prices debt & cash.',
            metrics: { 'Net Debt': 'Ignored', 'EV Impact': 'Incorrect', 'P/E': '15.0x' },
          },
        ],
        correctIndex: 0,
        explanation: 'Peer A is ₹1,000 Cr cheaper on an Enterprise Value basis even though both display the exact same 15× P/E headline!',
      },
    ],
  },
];
