import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { CalculatePage } from '../pages/CalculatePage';
import { ProgrammerPage } from '../pages/ProgrammerPage';
import { SolverPage } from '../pages/SolverPage';
import { SmartSolvePage } from '../pages/SmartSolvePage';
import { CloudAiPage } from '../pages/CloudAiPage';
import { GraphPage } from '../pages/GraphPage';
import { NotesPage } from '../pages/NotesPage';
import { ConvertPage } from '../pages/ConvertPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="calc" element={<CalculatePage />} />
          <Route path="programmer" element={<ProgrammerPage />} />
          <Route path="solve" element={<SolverPage />} />
          <Route path="ai" element={<SmartSolvePage />} />
          <Route path="ai/cloud" element={<CloudAiPage />} />
          <Route path="graph" element={<GraphPage />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="convert" element={<ConvertPage />} />
          <Route path="/" element={<Navigate to="/calc" replace />} />
          <Route path="*" element={<Navigate to="/calc" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
