'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { VersionedTransaction } from '@solana/web3.js';
import type { Row, ScanResult } from '@/lib/types';
import { taxPlan } from '@/lib/formula';
import { price, qty, short, sol, solscan, usd } from '@/lib/format';
import { Outcome, Progress, executePlan } from '@/lib/execute';
import { planCsv, receiptCsv } from '@/lib/receipt';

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

const ACTION_LABEL: Record<Row['action'], string> = { sell: 'Sell to USDC', close_dust: 'Close dust', abandon: 'No route: burn and close' };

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
  const [dustOpen, setDustOpen] = useState(false);
  const booted = useRef(false);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setDays(daysLeft());
    setMounted(true);
  }, []);

  const run = useCallback(async (wallet: string) => {
    setScanning(true);
    setError(null);
    setScan(null);
    setOutcome(null);
    setProgress(null);
    setExecError(null);
    try {
      const res = await fetch(`/api/scan?wallet=${encodeURIComponent(wallet.trim())}`);
      const body = await res.json();
      if (body.state === 'error') throw new Error(body.error);
      setScan(body as ScanResult);
      if (body.state === 'ok') setPicked(new Set((body.rows as Row[]).filter((r) => r.action === 'sell' && !r.thinExit).map((r) => r.mint)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'scan failed');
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
  const plan = taxPlan(selectedLoss, Number(gains) || 0, Number(rate) || 0);
  const dustRows = ok && includeDust ? ok.dust : [];
  const emptyAccts = ok && includeEmpty ? ok.emptyAccounts : [];
  const rentBack = [...selectedRows, ...dustRows].reduce((s, r) => s + r.rentLamports, 0) + emptyAccts.reduce((s, a) => s + a.rentLamports, 0);
  const canSign = !!ok && connected && publicKey?.toBase58() === ok.wallet && selectedRows.length + dustRows.length + emptyAccts.length > 0 && (!progress || progress.phase === 'done');
  const busy = !!progress && progress.phase !== 'done';

  const toggle = (mint: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(mint)) n.delete(mint);
      else n.add(mint);
      return n;
    });

  const book = async () => {
    if (!ok || !publicKey) return;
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
      const o = await executePlan({
        owner: ok.wallet,
        rows: [...selectedRows, ...dustRows],
        empties: emptyAccts,
        signAll,
        onProgress: setProgress,
      });
      setOutcome(o);
      const fresh = await (await fetch(`/api/scan?wallet=${ok.wallet}`)).json();
      setScan(fresh);
      setPicked(new Set());
    } catch (e) {
      setExecError(e instanceof Error ? e.message : 'execution failed');
      setProgress(null);
    }
  };

  const installed = wallets.filter((w) => w.readyState === 'Installed');

  return (
    <main className="sheet">
      <div className="margin" aria-hidden />
      <header className="masthead">
        <div className="kicker">
          <span>Schedule of unrealized losses</span>
          <span>{days !== null ? `${days} days to the year-end close` : ''}</span>
        </div>
        <h1>Writeoff</h1>
        <p className="lede">
          Every memecoin you still hold under water, priced at the exit Jupiter will actually pay, entered against your gains, sold and closed in one signing session.
        </p>
      </header>

      <section className="lookup" aria-label="Wallet">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) void run(input);
          }}
        >
          <label htmlFor="wallet">Wallet address</label>
          <div className="lookup-row">
            <input id="wallet" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste a Solana address" spellCheck={false} autoComplete="off" />
            <button type="submit" className="btn ink" disabled={scanning || !input.trim()}>
              {scanning ? 'Reading the chain' : 'Scan'}
            </button>
          </div>
        </form>
        <div className="connect">
          {!mounted ? null : connected && publicKey ? (
            <div className="connected">
              <span>{wallet?.adapter.name} {short(publicKey.toBase58())}</span>
              <button className="link" onClick={() => disconnect()}>Disconnect</button>
            </div>
          ) : installed.length ? (
            installed.map((w) => (
              <button key={w.adapter.name} className="btn" onClick={() => select(w.adapter.name)}>
                Connect {w.adapter.name}
              </button>
            ))
          ) : (
            <span className="muted">No wallet extension detected. Paste an address to read any wallet.</span>
          )}
        </div>
      </section>

      {error && <p className="notice" role="alert">{error}</p>}
      {scanning && <p className="notice quiet">Reading CoinGecko PnL, token accounts on Solana, and a Jupiter exit quote per bag.</p>}

      {scan?.state === 'not_retail' && (
        <section className="gate">
          <div className="stamp stamp-red">Not a retail wallet</div>
          <p>
            CoinGecko reports {usd(scan.realizedUsd, 0)} realized and {usd(scan.unrealizedUsd, 0)} unrealized across {scan.totalTokens.toLocaleString()} tokens. Writeoff prices wallets under {usd(scan.thresholdUsd, 0)} in aggregate PnL, so no figures are produced here.
          </p>
        </section>
      )}

      {scan?.state === 'empty' && (
        <section className="gate">
          <div className="stamp">Nothing to book</div>
          <p>{scan.reason}</p>
        </section>
      )}

      {ok && (
        <>
          <section className="summary" aria-label="Plan">
            <div className="total">
              <span className="label">Bookable loss, selected</span>
              <span className="figure loss">{usd(selectedLoss)}</span>
              <span className="sub">of {usd(ok.totalBookableLossUsd)} on the ledger across {ok.rows.length} positions</span>
            </div>
            <div className="offset">
              <label>
                <span>Realized gains this year</span>
                <span className="field"><i>$</i><input inputMode="decimal" value={gains} onChange={(e) => setGains(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0" /></span>
              </label>
              <label>
                <span>Tax rate</span>
                <span className="field"><input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^0-9.]/g, ''))} /><i>%</i></span>
              </label>
              <div className="line"><span>Offset against gains</span><b>{usd(plan.offsetUsd)}</b></div>
              <div className="line saved"><span>Estimated tax saved</span><b>{usd(plan.taxSavedUsd)}</b></div>
              <div className="line"><span>Rent returned on close</span><b>{sol(rentBack)}</b></div>
            </div>
          </section>

          <section className="ledger" aria-label="Positions">
            <table>
              <thead>
                <tr>
                  <th className="c-sel" />
                  <th>Token</th>
                  <th className="num">Held</th>
                  <th className="num">Avg cost <em>CoinGecko</em></th>
                  <th className="num">Cost basis</th>
                  <th className="num">Jupiter exit</th>
                  <th className="num">Bookable loss</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {ok.rows.map((r) => (
                  <tr key={r.mint} className={picked.has(r.mint) ? 'on' : ''}>
                    <td className="c-sel"><input type="checkbox" aria-label={`Select ${r.symbol}`} checked={picked.has(r.mint)} onChange={() => toggle(r.mint)} /></td>
                    <td>
                      <b className="sym">{r.symbol}</b>
                      <a className="mint" href={`https://solscan.io/token/${r.mint}`} target="_blank" rel="noreferrer">{short(r.mint)}</a>
                    </td>
                    <td className="num">{qty(r.held)}</td>
                    <td className="num">{price(r.avgCostUsd)}</td>
                    <td className="num">{usd(r.costBasisUsd)}</td>
                    <td className="num">{r.routes ? usd(r.exitUsd) : <span className="muted">no route</span>}</td>
                    <td className="num loss">{usd(r.bookableLossUsd)}</td>
                    <td>
                      <span className={`act act-${r.action}`}>{ACTION_LABEL[r.action]}</span>
                      {r.thinExit && (
                        <span className="badge" title={`CoinGecko value ${r.cgValueUsd !== null ? usd(r.cgValueUsd) : 'n/a'} against a Jupiter exit of ${usd(r.exitUsd)}`}>Thin exit</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!ok.rows.length && (
                  <tr><td colSpan={8} className="muted pad">No held position sits below its CoinGecko cost at today&apos;s exit.</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={6}>Total bookable loss</td>
                  <td className="num loss total-cell">{usd(ok.totalBookableLossUsd)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>

            {(ok.dust.length > 0 || ok.emptyAccounts.length > 0) && (
              <div className="rent">
                <h2>Rent recovery</h2>
                {ok.dust.length > 0 && (
                  <div className="rent-row">
                    <label>
                      <input type="checkbox" checked={includeDust} onChange={(e) => setIncludeDust(e.target.checked)} />
                      <span><b>Dust: close accounts, reclaim rent</b> {ok.dust.length} positions under $1 of cost basis ({usd(ok.dustBasisUsd)} combined)</span>
                    </label>
                    <button className="link" onClick={() => setDustOpen((o) => !o)}>{dustOpen ? 'Hide' : 'Show'}</button>
                  </div>
                )}
                {dustOpen && (
                  <ul className="dust">
                    {ok.dust.map((r) => (
                      <li key={r.mint}><b>{r.symbol}</b><span>{qty(r.held)} held</span><span>{usd(r.costBasisUsd, 4)} basis</span><span>{sol(r.rentLamports)}</span></li>
                    ))}
                  </ul>
                )}
                {ok.emptyAccounts.length > 0 && (
                  <div className="rent-row">
                    <label>
                      <input type="checkbox" checked={includeEmpty} onChange={(e) => setIncludeEmpty(e.target.checked)} />
                      <span><b>Empty token accounts</b> {ok.emptyAccounts.length} closable, {sol(ok.emptyAccounts.reduce((s, a) => s + a.rentLamports, 0))} locked as rent</span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="actions">
            <div>
              <button className="btn ink big" disabled={!canSign || busy} onClick={book}>
                {busy ? 'In progress' : `Book ${selectedRows.length} loss${selectedRows.length === 1 ? '' : 'es'} and close accounts`}
              </button>
              {!connected && <p className="muted">Connect the scanned wallet to sign. Reading is open to any address.</p>}
              {connected && publicKey && publicKey.toBase58() !== ok.wallet && <p className="muted">Connected wallet differs from the scanned address.</p>}
            </div>
            <button className="btn" onClick={() => download(`writeoff-plan-${ok.wallet.slice(0, 6)}.csv`, planCsv(ok.wallet, selectedRows, ok.provenance.asOf))} disabled={!selectedRows.length}>
              Download plan CSV
            </button>
          </section>

          <p className="prov">
            Read at slot {ok.provenance.slot.toLocaleString()} on {new Date(ok.provenance.asOf).toUTCString()}. {ok.provenance.coingeckoRows.toLocaleString()} of {ok.provenance.coingeckoTotalTokens.toLocaleString()} CoinGecko positions scanned, {ok.provenance.heldMints} still held on-chain, {ok.provenance.quoted} priced against Jupiter. Cost basis is CoinGecko average cost times the balance held on-chain.
          </p>
        </>
      )}

      {execError && <p className="notice" role="alert">{execError}</p>}
      {progress && progress.phase !== 'done' && (
        <section className="progress" aria-live="polite">
          <span className="label">{progress.phase}</span>
          <p>{progress.detail}</p>
          <ol>
            {progress.results.map((r) => (
              <li key={r.id}><span>{r.label}</span><a href={solscan(r.signature)} target="_blank" rel="noreferrer">{short(r.signature, 6)}</a><b>{r.status}</b></li>
            ))}
          </ol>
        </section>
      )}

      {outcome && (
        <section className="receipt" aria-label="Receipt">
          <div className="paper">
            <div className="stamp stamp-green">Booked</div>
            <h2>Receipt</h2>
            <p className="rline">{outcome.wallet}</p>
            <p className="rline">{new Date(outcome.finishedAt).toUTCString()}</p>
            <hr />
            <ol>
              {outcome.results.map((r) => (
                <li key={r.id} className={r.status}>
                  <span>{r.label}</span>
                  <a href={solscan(r.signature)} target="_blank" rel="noreferrer">{short(r.signature, 6)}</a>
                  <b>{r.status === 'finalized' ? (r.usdcReceived ? `+${usd(r.usdcReceived)} USDC` : `${(r.solDeltaLamports ?? 0) / 1e9 >= 0 ? '+' : ''}${((r.solDeltaLamports ?? 0) / 1e9).toFixed(5)} SOL`) : r.error ?? r.status}</b>
                </li>
              ))}
            </ol>
            <hr />
            <div className="rtotal"><span>USDC received</span><b>{usd(outcome.results.reduce((s, r) => s + (r.usdcReceived ?? 0), 0))}</b></div>
            <div className="rtotal"><span>Net SOL (rent back, less fees)</span><b>{(outcome.results.reduce((s, r) => s + (r.solDeltaLamports ?? 0), 0) / 1e9).toFixed(5)}</b></div>
            <div className="rtotal"><span>Positions verified closed on-chain</span><b>{outcome.postCondition.remainingMints.length === 0 ? 'all' : `${outcome.postCondition.remainingMints.length} remain`}</b></div>
            <button className="btn ink" onClick={() => download(`writeoff-receipt-${outcome.wallet.slice(0, 6)}.csv`, receiptCsv(outcome))}>Download receipt CSV</button>
          </div>
        </section>
      )}

      <footer>
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data by CoinGecko</a>
        <span>Exits quoted by Jupiter. Settled on Solana.</span>
        <span>Not tax advice.</span>
      </footer>
    </main>
  );
}
