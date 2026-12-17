# European options and hedge reconciliation

**Synthetic model outputs · 12 December 2026.** All five [reference cases](european-reference.csv) are for one unit of a European option, in USD, with no contract multiplier. The time to expiry $T$ is in years. Interest $r$ and continuous dividend yield $q$ are continuously compounded annual decimals. Volatility $\sigma$ is an annual decimal. The inputs are illustrative and carry no market date.

## Reproduce the reference values

Run the [offline check](verify_reference.py) from the repository root with Python 3.10 or later. It uses the standard library and reads both CSVs beside the script.

```sh
python docs/research/black-scholes-merton/verify_reference.py
```

The check prices the ten contracts using discounted spot and strike, estimates Greeks by finite differences, inverts each stored price and rebuilds the ledger from the spot path. It reports the largest absolute errors and exits with an error on a mismatch. Expect final cash of −2.6648010946 USD and zero shares. For independent review, retain a separate calculation and compare its results with the CSVs. Run `python -m unittest discover -s docs/research/black-scholes-merton -v` for [boundary regressions](test_reference.py) beyond the five interior examples.

## Prices and sensitivities

For positive spot $S$, strike $K$, time and volatility, set $A=e^{-qT}$ and $B=e^{-rT}$. Let $N$ and $\phi$ be the standard normal CDF and density. [Black & Scholes](https://doi.org/10.1086/260062) · [Merton](https://doi.org/10.2307/3003143) · [Shreve, ISBN 9780387401010](https://link.springer.com/book/9780387401010)

$$
d_1 = \frac{\ln(S/K)+(r-q+\sigma^2/2)T}{\sigma\sqrt{T}}, \qquad d_2=d_1-\sigma\sqrt{T}
$$

$$
C=SA N(d_1)-KB N(d_2), \qquad P=KB N(-d_2)-SA N(-d_1)
$$

| Column | Call | Put |
| --- | --- | --- |
| Delta per USD of spot | $A N(d_1)$ | $-A N(-d_1)$ |
| Gamma per squared USD | $A\phi(d_1)/(S\sigma\sqrt{T})$ | Same as call |
| Vega per unit volatility | $SA\phi(d_1)\sqrt{T}$ | Same as call |
| Rho per unit interest rate | $KTB N(d_2)$ | $-KTB N(-d_2)$ |
| Theta per calendar year, with $D=-SA\phi(d_1)\sigma/(2\sqrt{T})$ | $D-rKB N(d_2)+qSA N(d_1)$ | $D+rKB N(-d_2)-qSA N(-d_1)$ |

Divide vega and rho by 100 to quote a one-percentage-point sensitivity. Calendar theta has the opposite sign to the derivative with respect to remaining time. The CSV uses annual theta. Evaluate in double precision, round only for export and compare the ten-decimal fields with absolute tolerance $10^{-8}$.

**Checks for each row**

1. Recompute the prices. Require $C-P=SA-KB$ within $10^{-8}$ USD. For each price $V$, require $\Theta+(r-q)S\Delta+\sigma^2 S^2\Gamma/2-rV$ within $10^{-7}$ of zero using the stored Greeks.
2. Check central differences of price using a spot step of $0.0001 S$ and an absolute step of $10^{-5}$ for time, rate and volatility. Use the second central difference for gamma. Negate the time derivative for theta. Compare with absolute tolerance $10^{-5}$ using full-precision bumped prices.
3. Invert each price by bisection over annual volatility from zero to 3, using the zero-volatility limit. Require a bracket before solving. For these five rows, require both a repricing error below $10^{-8}$ USD and an absolute volatility error below $10^{-8}$ within 100 iterations. Report the residual and any failed case.
4. Exercise the at-the-money row, dividend case, negative rate, initial hedge and rebalance separately. For example, the first row gives a call of 10.4505835722 and a put of 5.5735260223. The difference is 4.8770575499 USD.

**Boundaries.** Reject nonfinite inputs, nonpositive spot or strike, negative time and negative volatility. At expiry return intrinsic value. At positive time with zero volatility return the positive part of the discounted forward difference for a call or its negative for a put. At a payoff kink flag undefined derivatives. For positive time, a call price must lie between $\max(SA-KB,0)$ and $SA$, and a put between $\max(KB-SA,0)$ and $KB$. At the lower bound report the zero-volatility limit. The upper bound has no finite implied volatility. At expiry implied volatility is unidentifiable. Flag missing brackets and out-of-bounds quotes explicitly.

## Discrete hedge ledger

The [cash ledger](hedge-ledger.csv) follows a long call with strike 100, initial remaining time 0.50 years and fixed pricing volatility 0.20. The three spots are 100, 105 and 97 at elapsed times 0, 0.25 and 0.50 years. Cash starts at zero. Both the funding rate and dividend yield are zero. Fractional shares are allowed. Use the OPEN and RESET reference deltas, then close the stock hedge at expiry. The call settles in cash.

- Pay the call premium at inception. At each hedge date target shares equal negative call delta. At expiry target zero and receive the positive part of terminal spot minus strike.
- Subtract the prior position from each target. Stock cash flow equals minus the share change times current spot. Charge USD 0.01 once for opening the option and USD 0.01 per absolute share traded, including closeout. Assume zero additional spread, impact, tax and borrow costs.
- Update cash by adding option cash and stock cash and subtracting positive fees. Verify each ledger field within $10^{-8}$ using unrounded intermediate values. Shares must finish at zero.

| Reconciliation | USD per option unit |
| --- | ---: |
| Option cash, including zero payoff | −5.6371977797 |
| Net stock cash | 2.9964902356 |
| Gross P&L | −2.6407075441 |
| Fees | 0.0240935505 |
| Net P&L and final cash | **−2.6648010946** |

Using the sum of squared log returns divided by elapsed years gives annualized realized variance of 0.0173218861. Opening implied variance is 0.0400000000. The variance difference has units of variance per year. The cash outcome also depends on the path, gamma, discrete rebalancing and costs. The ledger is the reconciliation control.

## Dated work still required

For a market surface, pin the valuation time, expiry convention, contract type, exercise and settlement terms, spot or forward, rates and dividend sources. Keep bid, ask, chosen mark and rejection reason for every quote. Check strike monotonicity and convexity, time consistency on a consistent forward and carry basis, repricing against quotes and residuals by expiry. Distinguish stale, crossed, missing and unbracketed quotes. Report coverage and excluded observations. Use an admitted time series to replay actual rebalance dates, spreads, financing, contract multipliers and costs before evaluating a dated result. [Review responsibilities](README.md#reproduction-and-open-work)
