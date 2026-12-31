import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { CalculatePage } from '../pages/CalculatePage';
import { ProgrammerPage } from '../pages/ProgrammerPage';
import { SolverPage } from '../pages/SolverPage';
import { CloudAiPage } from '../pages/CloudAiPage';
import { GraphPage } from '../pages/GraphPage';
import { NotesPage } from '../pages/NotesPage';
import { ConvertPage } from '../pages/ConvertPage';
import { StatsPage } from '../pages/StatsPage';
import { MatrixPage } from '../pages/MatrixPage';
import { DataTablePage } from '../pages/DataTablePage';
import { ScienceToolsPage } from '../pages/ScienceToolsPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="calc" element={<CalculatePage />} />
          <Route path="programmer" element={<ProgrammerPage />} />
          <Route path="solve" element={<SolverPage />} />
          <Route path="cloud-ai" element={<CloudAiPage />} />
          <Route path="ai" element={<Navigate to="/solve" replace />} />
          <Route path="ai/cloud" element={<Navigate to="/cloud-ai" replace />} />
          <Route path="graph" element={<GraphPage />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="convert" element={<ConvertPage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="matrix" element={<MatrixPage />} />
          <Route path="table" element={<DataTablePage />} />
          <Route path="tools" element={<ScienceToolsPage />} />
          <Route path="/" element={<Navigate to="/calc" replace />} />
          <Route path="*" element={<Navigate to="/calc" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
