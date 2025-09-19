import React, { useState, useEffect } from 'react';

function App() {
  const [question, setQuestion] = useState('');
  const [sql, setSql] = useState('');
  const [result, setResult] = useState(null);
  const [kpis, setKpis] = useState(null);
  const [charts, setCharts] = useState(null);

  useEffect(() => {
    fetch('/kpis').then(r => r.json()).then(setKpis);
    fetch('/charts').then(r => r.json()).then(setCharts);
  }, []);

  const handleAsk = async () => {
    const sqlRes = await fetch('/nl_to_sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    }).then(r => r.json());
    setSql(sqlRes.sql);
    const dataRes = await fetch('/run_query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: sqlRes.sql })
    }).then(r => r.json());
    setResult(dataRes);
  };

  return (
    <div style={{ padding: 32 }}>
      <h1>NL to SQL Dashboard</h1>

      {/* KPI Dashboard */}
      {kpis && (
        <div style={{ display: 'flex', gap: 32, marginBottom: 32 }}>
          <div style={{ background: '#f0f0f0', padding: 16, borderRadius: 8 }}>
            <b>Revenue</b><br />${kpis.revenue}
          </div>
          <div style={{ background: '#f0f0f0', padding: 16, borderRadius: 8 }}>
            <b>Orders</b><br />{kpis.orders}
          </div>
          <div style={{ background: '#f0f0f0', padding: 16, borderRadius: 8 }}>
            <b>Customers</b><br />{kpis.customers}
          </div>
        </div>
      )}

      {/* Chart Visualization */}
      {charts && (
        <div style={{ marginBottom: 32 }}>
          <h3>Monthly Sales Trend</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120 }}>
            {charts.sales_trend.map((item, i) => (
              <div key={i} style={{ width: 32, background: '#4caf50', height: (item.revenue / (Math.max(...charts.sales_trend.map(x => x.revenue)) || 1)) * 100 }} title={item.month} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
            {charts.sales_trend.map((item, i) => (
              <div key={i} style={{ width: 32, textAlign: 'center' }}>{item.month}</div>
            ))}
          </div>
          <h3 style={{ marginTop: 24 }}>Top 5 Products by Revenue</h3>
          <ol>
            {charts.top_products.map((item, i) => (
              <li key={i}>{item.product}: ${item.revenue}</li>
            ))}
          </ol>
        </div>
      )}

      {/* NL to SQL Query Interface */}
      <input
        value={question}
        onChange={e => setQuestion(e.target.value)}
        placeholder="Ask a business question..."
        style={{ width: 400, marginRight: 8 }}
      />
      <button onClick={handleAsk}>Ask</button>
      {sql && <div><b>SQL:</b> <pre>{sql}</pre></div>}
      {result && (
        <div>
          <b>Results:</b>
          <table border="1" cellPadding={4}>
            <thead>
              <tr>
                {result.columns.map((col, i) => <th key={i}>{col}</th>)}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => <td key={j}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default App;
