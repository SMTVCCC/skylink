import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import Dashboard from '@/pages/Dashboard'
import MyShares from '@/pages/MyShares'
import ShareAccess from '@/pages/ShareAccess'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/shares" element={<MyShares />} />
        <Route path="/share/:shareId" element={<ShareAccess />} />
        <Route path="/other" element={<div>Other Page - Coming Soon</div>} />
      </Routes>
    </Router>
  )
}

export default App
