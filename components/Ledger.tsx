'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { VersionedTransaction } from '@solana/web3.js';
import type { Row, ScanResult } from '@/lib/types';
import { taxPlan } from '@/lib/formula';
import { qty, short, sol, solscan } from '@/lib/format';
import { USD_FX, formatters, localeCurrency } from '@/lib/currency';
import type { Call } from '@/lib/calls';
import type { FxResponse } from '@/lib/market';
import { Outcome, Progress, executePlan } from '@/lib/execute';
import { planCsv, receiptCsv } from '@/lib/receipt';
import { GainsInput } from './GainsInput';
import { CurrencySelect } from './CurrencySelect';
import { MarketMood } from './MarketMood';
import { DataReceipt } from './DataReceipt';
import { ShareCard } from './ShareCard';
import { BagPostmortem } from './BagPostmortem';
import { Avatar, CopyButton, Disc, External, Mark, WriteoffBar } from './bits';

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function daysLeft(): number {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), 11, 31, 23, 59, 59));
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86_400_000));
}

const SLIPPAGE = 0.01;
const RATES = [0, 15, 24, 32];
const SAMPLES = [
  { addr: 'HPHGUYJnZ42QtDLXj58PRHY3fC84bgTeJA6GCF4L7XwT', title: 'Everyday memecoin trader', sub: 'A handful of losing bags, all with a Jupiter exit' },
  { addr: '57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d', title: 'Heavy pump.fun trader', sub: 'Many positions, partial fills, empty accounts to close' },
  { addr: 'MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa', title: 'Trading bot', sub: 'Shows how Writeoff refuses wallets that are not retail' },
];

export function Ledger() {
  const { wallets, select, publicKey, connected, disconnect, signAllTransactions, signTransaction, wallet } = useWallet();
  const [input, setInput] = useState('');
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [includeDust, setIncludeDust] = useState(true);
  const [includeEmpty, setIncludeEmpty] = useState(true);
  const [gains, setGains] = useState('');
  const [rate, setRate] = useState('24');
  const [progress, setProgress] = useState<Progress | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [days, setDays] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'big' | 'route'>('all');
  const [mounted, setMounted] = useState(false);
  const [fxResp, setFxResp] = useState<FxResponse | null>(null);
  const [scanCalls, setScanCalls] = useState<Call[]>([]);
  const [gainsCalls, setGainsCalls] = useState<Call[]>([]);
  const fx = fxResp ?? USD_FX;
  const { usd, fiat, price, symbol } = useMemo(() => formatters(fx), [fx]);
  const lastRate = useRef(1);
  const usdcTag = fx.currency === 'USD' ? ' USDC' : ' of USDC';
  const booted = useRef(false);
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setDays(daysLeft());
    setMounted(true);
  }, []);

  const loadFx = useCallback(async (cur: string) => {
    try {
      const body = (await (await fetch(`/api/fx?cur=${encodeURIComponent(cur)}`)).json()) as FxResponse | { state: 'error' };
      if ('currency' in body) {
        setFxResp(body);
        localStorage.setItem('writeoff.currency', body.currency);
      }
    } catch {
      /* the ledger stays in USD when CoinGecko rates are unreachable */
    }
  }, []);

  useEffect(() => {
    void loadFx(localStorage.getItem('writeoff.currency') ?? localeCurrency(navigator.language));
  }, [loadFx]);

  useEffect(() => {
    if (lastRate.current === fx.fxPerUsd) return;
    const k = fx.fxPerUsd / lastRate.current;
    lastRate.current = fx.fxPerUsd;
    setGains((g) => (g ? String(Math.round(Number(g) * k)) : g));
  }, [fx.fxPerUsd]);

  const run = useCallback(async (w: string) => {
    setScanning(true);
    setError(null);
    setScan(null);
    setOutcome(null);
    setProgress(null);
    setExecError(null);
    try {
      const res = await fetch(`/api/scan?wallet=${encodeURIComponent(w.trim())}`);
      const body = await res.json();
      if (body.state === 'error') throw new Error(body.error);
      setScan(body as ScanResult);
      setScanCalls((body.timings as Call[] | undefined) ?? []);
      if (body.state === 'ok') setPicked(new Set((body.rows as Row[]).filter((r) => r.action === 'sell' && !r.thinExit).map((r) => r.mint)));
    } catch (e) {
      setError(e instanceof TypeError ? 'Could not reach Writeoff. Check your connection and retry.' : e instanceof Error ? e.message : 'scan failed');
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const q = new URLSearchParams(window.location.search).get('wallet');
    if (q) {
      setInput(q);
      void run(q);
    }
  }, [run]);

  useEffect(() => {
    if (publicKey) {
      const k = publicKey.toBase58();
      setInput(k);
      void run(k);
    }
  }, [publicKey, run]);

  const ok = scan?.state === 'ok' ? scan : null;
  const selectedRows = useMemo(() => (ok ? ok.rows.filter((r) => picked.has(r.mint)) : []), [ok, picked]);
  const selectedLoss = selectedRows.reduce((s, r) => s + r.bookableLossUsd, 0);
  const selectedPaid = selectedRows.reduce((s, r) => s + r.costBasisUsd, 0);
  const selectedExit = selectedRows.reduce((s, r) => s + r.exitUsd, 0);
  const plan = taxPlan(selectedLoss * fx.fxPerUsd, Number(gains) || 0, Number(rate) || 0);
  const dustRows = ok && includeDust ? ok.dust : [];
  const emptyAccts = ok && includeEmpty ? ok.emptyAccounts : [];
  const rentBack = [...selectedRows, ...dustRows].reduce((s, r) => s + r.rentLamports, 0) + emptyAccts.reduce((s, a) => s + a.rentLamports, 0);
  const owner = !!ok && connected && publicKey?.toBase58() === ok.wallet;
  const canSign = owner && selectedRows.length + dustRows.length + emptyAccts.length > 0 && (!progress || progress.phase === 'done');
  const busy = !!progress && progress.phase !== 'done';
  const visible = useMemo(() => {
    if (!ok) return [];
    return ok.rows.filter((r) => (filter === 'big' ? r.bookableLossUsd >= 10 : filter === 'route' ? r.routes > 0 : true));
  }, [ok, filter]);

  const toggle = (mint: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(mint)) n.delete(mint);
      else n.add(mint);
      return n;
    });

  const book = async () => {
    if (!ok || !publicKey) return;
    dlg.current?.close();
    setExecError(null);
    setOutcome(null);
    try {
      const signAll = async (txs: VersionedTransaction[]) => {
        if (signAllTransactions) return signAllTransactions(txs);
        if (!signTransaction) throw new Error('This wallet cannot sign transactions');
        const out: VersionedTransaction[] = [];
        for (const t of txs) out.push(await signTransaction(t));
        return out;
      };
      const o = await executePlan({ owner: ok.wallet, rows: [...selectedRows, ...dustRows], empties: emptyAccts, signAll, onProgress: setProgress });
      setOutcome(o);
      const fresh = await (await fetch(`/api/scan?wallet=${ok.wallet}&fresh=1`)).json();
      setScan(fresh);
      setPicked(new Set());
    } catch (e) {
      setExecError(e instanceof Error ? e.message : 'execution failed');
      setProgress(null);
    }
  };

  const installed = wallets.filter((w) => w.readyState === 'Installed');
  const connectBtn = !mounted ? null : connected && publicKey ? (
    <button className="btn sm" onClick={() => disconnect()} title="Disconnect">
      <span className="dot" /> {wallet?.adapter.name} {short(publicKey.toBase58())}
    </button>
  ) : installed.length ? (
    <button className="btn sm" onClick={() => select(installed[0].adapter.name)}>Connect {installed[0].adapter.name}</button>
  ) : null;

  const lookup = (big?: boolean) => (
    <form
      className={big ? 'start-form' : 'lookup'}
      onSubmit={(e) => {
        e.preventDefault();
        if (input.trim()) void run(input);
      }}
    >
      <label htmlFor={big ? 'wallet-big' : 'wallet'} className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Wallet address</label>
      <input id={big ? 'wallet-big' : 'wallet'} className="input mono" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste a Solana address" spellCheck={false} autoComplete="off" />
      <button type="submit" className="btn primary" disabled={scanning}>{scanning ? 'Reading' : 'Scan'}</button>
    </form>
  );

  const bookLabel = busy ? 'In progress' : !selectedRows.length ? 'Select a bag to book' : !connected ? `Connect wallet to book ${selectedRows.length}` : !owner ? 'Connect the scanned wallet' : `Book ${selectedRows.length} loss${selectedRows.length === 1 ? '' : 'es'}`;
  const needsConnect = !!ok && !connected && selectedRows.length > 0 && installed.length > 0;
  const onBook = () => (needsConnect ? select(installed[0].adapter.name) : dlg.current?.showModal());
  const bookDisabled = busy || (!needsConnect && !canSign);
  const signHint = !ok ? '' : !connected ? 'Connect the scanned wallet to sign. Reading is open to any address.' : !owner ? 'The connected wallet differs from the scanned address.' : '';

  const figure = (
    <div className="rail-fig">
      <span className="rail-label">Bookable loss</span>
      <span className="figure">{usd(selectedLoss)}</span>
    </div>
  );

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <a className="brand" href="/"><Mark /> Writeoff</a>
          <span className="chip hide-sm"><span className="dot" /> Solana</span>
          {days !== null && <span className="chip warn hide-sm">Tax year closes in {days} days</span>}
          {fxResp && <CurrencySelect value={fxResp.currency} list={fxResp.currencies} onChange={(c) => void loadFx(c)} />}
          {connectBtn}
        </div>
      </header>

      <main className="wrap">
        {error && <p className="notice" role="alert">{error} <button className="link" onClick={() => input && void run(input)}>Retry</button></p>}

        {!ok && !scan && !scanning && !error && (
          <section className="panel start" aria-label="Find your losses">
            <h1>Find the losses hiding in a wallet</h1>
            {lookup(true)}
            <div>
              <p className="hint" style={{ marginBottom: 8 }}>Or try a public wallet</p>
              <div className="samples">
                {SAMPLES.map((s) => (
                  <button key={s.addr} type="button" className="sample" onClick={() => { setInput(s.addr); void run(s.addr); }}>
                    <Avatar seed={s.addr} />
                    <span className="tok-t">
                      <span className="tok-sym">{s.title}</span>
                      <span className="tok-sub">{s.sub}</span>
                    </span>
                    <span className="mono muted">{short(s.addr)}</span>
                  </button>
                ))}
              </div>
            </div>
            <ul className="steps">
              <li><b>Read</b><span>Balances and what you paid come from CoinGecko, checked against Solana.</span></li>
              <li><b>Price</b><span>Each bag is valued at what Jupiter will pay for it right now.</span></li>
              <li><b>Book</b><span>One approval sells every bag and closes its empty account.</span></li>
            </ul>
          </section>
        )}

        {(scan || scanning) && (
          <div className="ident">
            <Avatar seed={ok?.wallet ?? scan?.wallet ?? input} />
            <div className="ident-main">
              <div className="ident-addr">
                <span className="mono" style={{ fontSize: 16 }}>{scan ? short(scan.wallet, 5) : short(input || '        ', 5)}</span>
                {scan && <CopyButton text={scan.wallet} />}
                {scan && <span className={owner ? 'chip saved' : 'chip'}>{owner ? 'Connected' : 'Watch-only'}</span>}
                {ok && <span className="chip" title={`Read at ${new Date(ok.provenance.asOf).toUTCString()}`}>Slot {ok.provenance.slot.toLocaleString()} · {new Date(ok.provenance.asOf).toISOString().slice(11, 16)} UTC</span>}
              </div>
              <div className="ident-facts">
                {ok ? (
                  <><b>{ok.provenance.heldMints}</b> tokens held, <b>{ok.rows.length}</b> under water, <b>{sol(ok.reclaimableRentLamports)}</b> of deposit to reclaim</>
                ) : scanning ? 'Reading CoinGecko, Solana and Jupiter' : ''}
              </div>
            </div>
            {lookup()}
            {ok && <ShareCard wallet={ok.wallet} amount={ok.totalBookableLossUsd} />}
          </div>
        )}

        {ok && fxResp && <MarketMood fng={fxResp.fng} market={fxResp.market} />}

        {scan?.state === 'not_retail' && (
          <section className="panel gate" aria-label="Not a retail wallet">
            <span className="chip loss">Not a retail wallet</span>
            <p>This wallet is too large for Writeoff to price. CoinGecko reports its aggregate PnL above {usd(scan.thresholdUsd, 0)}, which marks a trading desk or a bot rather than a person, so no loss figures are shown.</p>
            <div className="gate-grid">
              <div><b>{usd(scan.realizedUsd, 0)}</b><span>realized</span></div>
              <div><b>{usd(scan.unrealizedUsd, 0)}</b><span>unrealized</span></div>
              <div><b>{scan.totalTokens.toLocaleString()}</b><span>tokens traded</span></div>
            </div>
          </section>
        )}

        {scan?.state === 'empty' && (
          <section className="panel empty" aria-label="Nothing to book">
            <h2>Nothing to book</h2>
            <p>{scan.reason}</p>
          </section>
        )}

        {scanning && (
          <div className="grid">
            <section className="panel" aria-busy="true" aria-label="Loading positions">
              <div className="panel-head"><h2 className="grow">Losing positions</h2></div>
              {[0, 1, 2, 3, 4].map((i) => <div className="skel" key={i} />)}
            </section>
            <aside className="panel rail" aria-hidden><div className="rail-fig"><span className="rail-label">Bookable loss</span><span className="figure muted">$0.00</span></div></aside>
          </div>
        )}

        {ok && (
          <div className="grid">
            <div>
              <section className="panel" aria-label="Losing positions">
                <div className="panel-head">
                  <h2 className="grow">Losing positions</h2>
                  <span className="muted" style={{ fontSize: 13 }}>Largest loss first</span>
                </div>
                <div className="toolbar">
                  <button className="fchip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
                  <button className="fchip" aria-pressed={filter === 'big'} onClick={() => setFilter('big')}>Loss over $10</button>
                  <button className="fchip" aria-pressed={filter === 'route'} onClick={() => setFilter('route')}>Has a Jupiter route</button>
                  <span className="sel-count">
                    <span>Selected <b>{selectedRows.length}</b> of {ok.rows.length}</span>
                    <button className="link" onClick={() => setPicked(new Set(ok.rows.filter((r) => r.action === 'sell' && !r.thinExit).map((r) => r.mint)))}>Select all</button>
                    <button className="link" onClick={() => setPicked(new Set())}>Clear</button>
                  </span>
                </div>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Select</span></th>
                      <th>Token</th>
                      <th className="num">Held</th>
                      <th className="num">Paid</th>
                      <th className="num">Jupiter exit</th>
                      <th>Exit vs paid</th>
                      <th className="num">Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r) => (
                      <tr key={r.mint} className={picked.has(r.mint) ? '' : 'off'}>
                        <td><input type="checkbox" className="cb" aria-label={`Select ${r.symbol}`} checked={picked.has(r.mint)} onChange={() => toggle(r.mint)} /></td>
                        <td className="c-tok">
                          <div className="tok">
                            <Disc seed={r.mint} label={r.symbol} src={r.imageUrl} />
                            <div className="tok-t">
                              <span className="tok-sym">{r.symbol}</span>
                              <span className="tok-sub">
                                <a className="ext mono" style={{ fontSize: 12 }} href={`https://solscan.io/token/${r.mint}`} target="_blank" rel="noreferrer">{short(r.mint)} <External /></a>
                                <BagPostmortem row={r} wallet={ok.wallet} />
                                {r.action === 'abandon' && <span className="chip warn" style={{ height: 20, fontSize: 11 }}>No route: burn</span>}
                                {r.balanceUnconfirmed && <span className="chip warn" style={{ height: 20, fontSize: 11 }} title={r.cgBalance === null ? 'CoinGecko has no balance for this mint; the on-chain amount is used' : `CoinGecko balance ${qty(r.cgBalance)} differs from the on-chain ${qty(r.held)}; the on-chain amount is used`}>Balance unconfirmed</span>}
                                {r.thinExit && <span className="chip warn" style={{ height: 20, fontSize: 11 }} title={`CoinGecko value ${r.cgValueUsd !== null ? usd(r.cgValueUsd) : 'n/a'} against a Jupiter exit of ${usd(r.exitUsd)}; pool reserve ${r.poolReserveUsd !== null ? usd(r.poolReserveUsd) : 'n/a'}`}>Thin exit</span>}
                              </span>
                              <span className="tok-meta">Paid {usd(r.costBasisUsd)} · Exit {r.routes ? usd(r.exitUsd) : 'none'} · Pool {r.poolReserveUsd !== null ? usd(r.poolReserveUsd) : 'n/a'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="num c-held"><div className="cell2"><span>{qty(r.held)}</span><span className="sub">avg {price(r.avgCostUsd)}</span></div></td>
                        <td className="num c-paid">{usd(r.costBasisUsd)}<span className="m-only"></span></td>
                        <td className="num c-exit">
                          {r.routes ? (
                            <div className="cell2"><span>{usd(r.exitUsd)}</span><span className="sub">{r.priceImpactPct !== null ? `${r.priceImpactPct.toFixed(2)}% impact` : 'quoted'}</span></div>
                          ) : <span className="muted">no route</span>}
                        </td>
                        <td className="c-bar"><WriteoffBar paid={r.costBasisUsd} exit={r.exitUsd} /></td>
                        <td className="num c-loss">
                          <div className="cell2"><span className="loss-v">{usd(-r.bookableLossUsd)}</span><span className="sub">{r.costBasisUsd > 0 ? `${Math.round((r.bookableLossUsd / r.costBasisUsd) * 100)}% below cost` : ''}</span></div>
                        </td>
                      </tr>
                    ))}
                    {!visible.length && (
                      <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', height: 96 }}>{ok.rows.length ? 'No position matches this filter.' : 'No held position sits below its CoinGecko cost at today’s exit.'}</td></tr>
                    )}
                  </tbody>
                </table>
              </section>

              {(ok.dust.length > 0 || ok.emptyAccounts.length > 0) && (
                <section className="panel" style={{ marginTop: 20 }} aria-label="Rent recovery">
                  <div className="panel-head"><h2 className="grow">Deposit to reclaim</h2><span className="muted" style={{ fontSize: 13 }}>{sol(ok.reclaimableRentLamports)}</span></div>
                  <div className="rows">
                    {ok.dust.length > 0 && (
                      <label className="row">
                        <input type="checkbox" className="cb" checked={includeDust} onChange={(e) => setIncludeDust(e.target.checked)} />
                        <span className="grow"><b>Close {ok.dust.length} dust positions</b><span>Under $1 of cost each, {usd(ok.dustBasisUsd)} combined. They are burned, the account is closed, the deposit comes back.</span></span>
                        <span className="muted">{sol(ok.dust.reduce((s, r) => s + r.rentLamports, 0))}</span>
                      </label>
                    )}
                    {ok.emptyAccounts.length > 0 && (
                      <label className="row">
                        <input type="checkbox" className="cb" checked={includeEmpty} onChange={(e) => setIncludeEmpty(e.target.checked)} />
                        <span className="grow"><b>Close {ok.emptyAccounts.length} empty token accounts</b><span>Nothing is held in them, so closing costs nothing and returns the deposit.</span></span>
                        <span className="muted">{sol(ok.emptyAccounts.reduce((s, a) => s + a.rentLamports, 0))}</span>
                      </label>
                    )}
                  </div>
                </section>
              )}

              <p className="prov">
                Read at slot {ok.provenance.slot.toLocaleString()}, {new Date(ok.provenance.asOf).toUTCString()}. {ok.provenance.coingeckoRows.toLocaleString()} of {ok.provenance.coingeckoTotalTokens.toLocaleString()} CoinGecko positions scanned, {ok.provenance.heldMints} still held on-chain, {ok.provenance.quoted} priced against Jupiter. Paid is CoinGecko average cost times the balance held on-chain.
              </p>

              {execError && <p className="notice" role="alert" style={{ marginTop: 16 }}>{execError}</p>}

              {progress && progress.phase !== 'done' && (
                <section className="panel" style={{ marginTop: 20 }} aria-live="polite" aria-label="Progress">
                  <div className="panel-head"><h2 className="grow">{progress.phase}</h2><span className="muted" style={{ fontSize: 13 }}>{progress.detail}</span></div>
                  <ol className="steps-list">
                    {progress.results.map((r) => (
                      <li key={r.id}><span className="grow">{r.label}</span><a className="ext mono" style={{ fontSize: 12 }} href={solscan(r.signature)} target="_blank" rel="noreferrer">{short(r.signature, 6)} <External /></a><span className={`state ${r.status}`}>{r.status}</span></li>
                    ))}
                  </ol>
                </section>
              )}

              {outcome && (
                <section className="panel" style={{ marginTop: 20 }} aria-label="Receipt">
                  <div className="panel-head"><h2 className="grow">Receipt</h2><span className="chip saved">Booked</span></div>
                  <ol className="steps-list">
                    {outcome.results.map((r) => (
                      <li key={r.id}>
                        <span className="grow">{r.label}</span>
                        <a className="ext mono" style={{ fontSize: 12 }} href={solscan(r.signature)} target="_blank" rel="noreferrer">{short(r.signature, 6)} <External /></a>
                        <b style={{ fontWeight: 500, minWidth: 96, textAlign: 'right' }}>{r.status === 'finalized' ? (r.usdcReceived ? `+${usd(r.usdcReceived)}${usdcTag}` : `${(r.solDeltaLamports ?? 0) / 1e9 >= 0 ? '+' : ''}${((r.solDeltaLamports ?? 0) / 1e9).toFixed(5)} SOL`) : r.error ?? r.status}</b>
                      </li>
                    ))}
                  </ol>
                  <div className="totals">
                    <div className="kv"><span>USDC received</span><b>{usd(outcome.results.reduce((s, r) => s + (r.usdcReceived ?? 0), 0))}</b></div>
                    <div className="kv"><span>Net SOL, deposits back less fees</span><b>{(outcome.results.reduce((s, r) => s + (r.solDeltaLamports ?? 0), 0) / 1e9).toFixed(5)}</b></div>
                    <div className="kv"><span>Positions verified closed on-chain</span><b>{outcome.postCondition.remainingMints.length === 0 ? 'All' : `${outcome.postCondition.remainingMints.length} remain`}</b></div>
                    <button className="btn" style={{ marginTop: 12, alignSelf: 'flex-start' }} onClick={() => download(`writeoff-receipt-${outcome.wallet.slice(0, 6)}.csv`, receiptCsv(outcome))}>Download receipt CSV</button>
                  </div>
                </section>
              )}
            </div>

            <aside className="panel rail" aria-label="Plan">
              {figure}
              <div className="rail-sub">{selectedRows.length} of {ok.rows.length} bags{selectedPaid > 0 ? `, ${Math.round((selectedLoss / selectedPaid) * 100)}% below what you paid` : ''}</div>
              <div>
                <WriteoffBar paid={selectedPaid} exit={selectedExit} wide />
                <div className="legend">
                  <span><i style={{ background: '#4b5563' }} />Exit {usd(selectedExit)}</span>
                  <span><i style={{ background: 'var(--loss)' }} />Loss {usd(selectedLoss)}</span>
                  <span>Paid {usd(selectedPaid)}</span>
                </div>
              </div>
              <div className="sep" />
              <div>
                <GainsInput wallet={ok.wallet} value={gains} onChange={setGains} symbol={symbol} fxPerUsd={fx.fxPerUsd} fmt={usd} onCalls={setGainsCalls} />
                <div className="chips" role="group" aria-label="Tax rate">
                  {RATES.map((r) => <button key={r} className="fchip" aria-pressed={Number(rate) === r} onClick={() => setRate(String(r))}>{r}%</button>)}
                  <input className="input" aria-label="Other tax rate" placeholder="Other" inputMode="decimal" value={RATES.includes(Number(rate)) ? '' : rate} onChange={(e) => setRate(e.target.value.replace(/[^0-9.]/g, ''))} />
                </div>
              </div>
              <div>
                <div className="kv"><span>Offset against gains</span><b>{fiat(plan.offsetUsd)}</b></div>
                <div className={plan.taxSavedUsd > 0 ? 'kv saved' : 'kv'}><span>Estimated tax saved</span><b>{fiat(plan.taxSavedUsd)}</b></div>
                <div className="kv"><span>Sold for, about</span><b>{usd(selectedExit)}{usdcTag}</b></div>
                <div className="kv"><span>Minimum received ({SLIPPAGE * 100}% slippage)</span><b>{usd(selectedExit * (1 - SLIPPAGE))}</b></div>
                <div className="kv"><span>Deposit returned</span><b>{sol(rentBack)}{fx.solFiat !== null && <span className="muted" style={{ fontWeight: 400 }}> ≈ {fiat((rentBack / 1e9) * fx.solFiat)}</span>}</b></div>
              </div>
              {Number(gains) > 0 && selectedRows.length > 0 ? (
                <p className="hint" style={{ color: 'var(--text)' }}>Selling these {selectedRows.length} {selectedRows.length === 1 ? 'bag' : 'bags'} offsets {fiat(plan.offsetUsd)} of your {fiat(Number(gains))} gains{Number(rate) > 0 ? `, saving about ${fiat(plan.taxSavedUsd)} at ${rate}%` : ''}.</p>
              ) : (
                <p className="hint">Tick bags and enter this year’s realized gains to see the tax saved.</p>
              )}
              <button className="btn primary block" disabled={bookDisabled} onClick={onBook}>{bookLabel}</button>
              {signHint && <p className="hint">{signHint}</p>}
              <button className="btn" onClick={() => download(`writeoff-plan-${ok.wallet.slice(0, 6)}.csv`, planCsv(ok.wallet, selectedRows, ok.provenance.asOf))} disabled={!selectedRows.length}>Download plan CSV</button>
            </aside>
          </div>
        )}

        {ok && <DataReceipt calls={[...scanCalls, ...gainsCalls, ...(fxResp?.calls ?? [])]} slot={ok.provenance.slot} asOf={ok.provenance.asOf} />}

        <footer className="foot">
          <a className="brand" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer"><img src="/brand/coingecko.png" alt="" width={16} height={16} />Data by CoinGecko</a>
          <span className="brand"><img src="/brand/jupiter.svg" alt="" width={16} height={16} />Exits quoted by Jupiter. <img src="/brand/solana.png" alt="" width={16} height={16} />Settled on Solana.</span>
          <span>Not tax advice.</span>
        </footer>
      </main>

      {ok && (
        <div className="dock">
          {figure}
          <button className="btn primary" disabled={bookDisabled} onClick={onBook}>{bookLabel}</button>
        </div>
      )}

      <dialog ref={dlg} aria-labelledby="dlg-title" onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}>
        <div className="dlg-head">
          <h2 id="dlg-title">Review before you sign</h2>
          <p>Your wallet asks once. Each sale and its account close happen in one transaction, all or nothing per bag.</p>
        </div>
        <div className="dlg-list">
          {selectedRows.map((r) => (
            <label className="dlg-row" key={r.mint}>
              <input type="checkbox" className="cb" checked onChange={() => toggle(r.mint)} aria-label={`Remove ${r.symbol} from the batch`} />
              <Disc seed={r.mint} label={r.symbol} size={28} src={r.imageUrl} />
              <span className="grow"><b style={{ fontWeight: 500 }}>Sell {qty(r.held)} {r.symbol}</b><span className="sub">Close the account, deposit back {sol(r.rentLamports)}</span></span>
              <b style={{ fontWeight: 500 }}>+{usd(r.exitUsd)}</b>
            </label>
          ))}
          {dustRows.length > 0 && <div className="dlg-row"><span className="grow"><b style={{ fontWeight: 500 }}>Close {dustRows.length} dust positions</b></span><span className="muted">{sol(dustRows.reduce((s, r) => s + r.rentLamports, 0))}</span></div>}
          {emptyAccts.length > 0 && <div className="dlg-row"><span className="grow"><b style={{ fontWeight: 500 }}>Close {emptyAccts.length} empty accounts</b></span><span className="muted">{sol(emptyAccts.reduce((s, a) => s + a.rentLamports, 0))}</span></div>}
        </div>
        <div className="dlg-foot">
          <div>
            <div className="kv"><span>You receive about</span><b>{usd(selectedExit)}{usdcTag}</b></div>
            <div className="kv"><span>At least ({SLIPPAGE * 100}% slippage)</span><b>{usd(selectedExit * (1 - SLIPPAGE))}{usdcTag}</b></div>
            <div className="kv"><span>Worst price impact</span><b>{Math.max(0, ...selectedRows.map((r) => r.priceImpactPct ?? 0)).toFixed(2)}%</b></div>
            <div className="kv"><span>Deposit returned</span><b>{sol(rentBack)}{fx.solFiat !== null && <span className="muted" style={{ fontWeight: 400 }}> ≈ {fiat((rentBack / 1e9) * fx.solFiat)}</span>}</b></div>
            <div className="kv"><span>Loss booked</span><b>{usd(selectedLoss)}</b></div>
          </div>
          <div className="dlg-actions">
            <button className="btn" onClick={() => dlg.current?.close()}>Cancel</button>
            <button className="btn primary" onClick={book} disabled={!canSign}>Approve in wallet</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
