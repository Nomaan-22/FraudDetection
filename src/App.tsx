import { Analyzer } from "./components/Analyzer";
import { Hero } from "./components/Hero";
import {
  Contributions,
  DatasetEvolution,
  Evidence,
  FeatureEngineering,
  GraphInsight,
  Pipeline,
  ResearchThesis,
} from "./components/ResearchSections";
import { TransactionSimulator } from "./components/TransactionSimulator";

function App() {
  return (
    <>
      <header className="site-header">
        <a className="brand-mark" href="#top" aria-label="UPI Fraud Intelligence Lab home">
          <span className="brand-glyph">UPI</span>
          <span>Fraud Intelligence Lab</span>
        </a>
        <nav className="nav-links" aria-label="Primary navigation">
          <a href="#dataset">Dataset</a>
          <a href="#simulator">Simulator</a>
          <a href="#lab">Live Lab</a>
          <a href="#evidence">Evidence</a>
          <a href="#contribution">Contribution</a>
        </nav>
      </header>

      <main>
        <Hero />
        <ResearchThesis />
        <DatasetEvolution />
        <FeatureEngineering />
        <TransactionSimulator />
        <Analyzer />
        <Pipeline />
        <Evidence />
        <GraphInsight />
        <Contributions />
      </main>

      <footer className="site-footer">
        <span>UPI Fraud Intelligence Lab</span>
        <small>Built for BE final-year project demonstration using your notebook results.</small>
      </footer>
    </>
  );
}

export default App;
