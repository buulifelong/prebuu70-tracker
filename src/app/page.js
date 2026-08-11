"use client";

import { useState, useEffect } from 'react';
import { getDashboardData, triggerSync } from './actions';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [host, setHost] = useState('');

  // Fetch data from local db
  const fetchData = async () => {
    try {
      const db = await getDashboardData();
      setData(db);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Get host name for tracking URLs
    if (typeof window !== 'undefined') {
      setHost(window.location.origin);
    }

    // Auto-refresh stats every 3 seconds for live presentation
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await triggerSync();
      if (result.success) {
        setData(result.db);
        alert('Sync completed successfully!');
      } else {
        alert('Sync failed. Check your internet connection.');
      }
    } catch (err) {
      console.error(err);
      alert('Error syncing data.');
    } finally {
      setSyncing(false);
    }
  };

  // ฟังก์ชันสำหรับ Export ข้อมูลสถิติเป็นไฟล์ CSV สำหรับเปิดใน Excel
  const exportToExcelCSV = () => {
    const facultiesList = data?.faculties || [];
    if (facultiesList.length === 0) {
      alert("ไม่มีข้อมูลสำหรับส่งออก");
      return;
    }

    // 1. ดึงวัน-เวลาปัจจุบัน ณ ตอนกด Export
    const now = new Date();
    const formattedDate = now.toLocaleDateString("th-TH", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    // 2. กำหนด Header ของไฟล์ (ใส่ \uFEFF เพื่อให้ Excel อ่านภาษาไทยไม่เป็นต่างดาว)
    let csvContent = "\uFEFF";

    // แสดงบรรทัดหัวเรื่องสรุปและวันที่ดึงข้อมูล
    csvContent += `รายงานสถิตียอดคลิกลิงก์รายคณะ (PREBUU 70)\n`;
    csvContent += `วันที่ดึงข้อมูล: "${formattedDate}"\n\n`;

    // หัวคอลัมน์ของตาราง
    csvContent += `ลำดับ,ชื่อคณะ,ยอดคลิกลิงก์\n`;

    // 3. วนลูปข้อมูลแต่ละคณะ
    facultiesList.forEach((item, index) => {
      const no = index + 1;
      const facultyName = `"${item.faculty || ''}"`;
      const clicks = item.clickCount || 0;

      csvContent += `${no},${facultyName},${clicks}\n`;
    });

    // 4. คำนวณยอดรวมทั้งหมดไว้บรรทัดท้ายสุด
    const totalCount = facultiesList.reduce((sum, f) => sum + (f.clickCount || 0), 0);
    csvContent += `\n,,ยอดคลิกรวมทั้งหมด: ${totalCount}\n`;

    // 5. สร้างไฟล์และสั่งดาวน์โหลดอัตโนมัติ
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    const dateFileName = now.toISOString().slice(0, 10);
    link.setAttribute("href", url);
    link.setAttribute("download", `PREBUU70_Click_Stats_${dateFileName}.csv`);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopy = (id, trackingUrl) => {
    navigator.clipboard.writeText(trackingUrl);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading || !data) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>Loading database...</p>
      </div>
    );
  }

  // Calculate statistics
  const faculties = data.faculties || [];
  const totalClicks = faculties.reduce((acc, f) => acc + f.clickCount, 0);
  
  // Sort faculties by click count for rankings
  const rankedFaculties = [...faculties].sort((a, b) => b.clickCount - a.clickCount);
  const topFaculty = rankedFaculties[0]?.clickCount > 0 ? rankedFaculties[0] : null;
  const maxClicks = topFaculty ? topFaculty.clickCount : 1;

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="header-brand">
          <div className="brand-logo">PRE</div>
          <div className="brand-text">
            <h1>BUU 70 Click Tracker</h1>
            <p>ระบบติดตามและย่อลิงก์สำหรับตรวจสอบข้อมูลคณะ</p>
          </div>
        </div>
        <div className="header-actions">
          <button 
            className={`btn btn-secondary ${syncing ? 'loading' : ''}`} 
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? 'Syncing...' : 'Sync จาก Google Sheet'}
          </button>
          
          {/* ปุ่ม Export Excel (CSV) */}
          <button 
            className="btn btn-action" 
            style={{ backgroundColor: '#10b981', color: '#ffffff', borderColor: '#10b981' }} 
            onClick={exportToExcelCSV}
          >
            📊 Export Excel
          </button>
        </div>
      </header>

      {/* Overview Cards */}
      <section className="stats-overview">
        <div className="stat-card">
          <div className="stat-icon clicks-icon">📊</div>
          <div className="stat-content">
            <span className="stat-label">ยอดคลิกรวมทั้งหมด</span>
            <span className="stat-value">{totalClicks}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon top-icon">🏆</div>
          <div className="stat-content">
            <span className="stat-label">คณะยอดนิยมอันดับ 1</span>
            <span className="stat-value-text">
              {topFaculty ? topFaculty.faculty : 'ยังไม่มีข้อมูลการคลิก'}
            </span>
            {topFaculty && (
              <span className="stat-sub">{topFaculty.clickCount} คลิก</span>
            )}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon sync-icon">🕒</div>
          <div className="stat-content">
            <span className="stat-label">อัปเดตล่าสุด</span>
            <span className="stat-value-text">
              {new Date(data.lastSync).toLocaleString('th-TH')}
            </span>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <main className="dashboard-grid">
        {/* Left Side: Faculties Link Manager */}
        <section className="links-section">
          <div className="section-header">
            <h2>จัดการลิงก์ย่อรายคณะ ({faculties.length} คณะ)</h2>
            <span className="live-badge">Live Updates</span>
          </div>
          
          <div className="links-list">
            {faculties.map((item) => {
              const trackingUrl = `${host}/r/${item.id}`;
              const isCopied = copiedId === item.id;
              
              return (
                <div key={item.id} className="link-item-card">
                  <div className="link-card-body">
                    <div className="link-info">
                      <h3>{item.faculty}</h3>
                      <div className="url-container">
                        <span className="short-url">{trackingUrl}</span>
                        <span className="arrow">➔</span>
                        <a 
                          href={item.targetUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="dest-url"
                          title={item.targetUrl}
                        >
                          Google Drive Link
                        </a>
                      </div>
                    </div>
                    
                    <div className="link-clicks">
                      <span className="click-number">{item.clickCount}</span>
                      <span className="click-label">คลิก</span>
                    </div>
                  </div>
                  
                  <div className="link-card-actions">
                    <button 
                      onClick={() => handleCopy(item.id, trackingUrl)}
                      className={`btn-action btn-copy ${isCopied ? 'copied' : ''}`}
                    >
                      {isCopied ? '✓ คัดลอกแล้ว' : '📋 คัดลอกลิงก์ย่อ'}
                    </button>
                    <a 
                      href={`/r/${item.id}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn-action btn-test"
                    >
                      🔗 ทดสอบลิงก์ย่อ
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Side: Real-time Leaderboard / Comparison */}
        <section className="leaderboard-section">
          <div className="section-header">
            <h2>อันดับความนิยม (Rankings)</h2>
            <span className="badge-rank">เรียงตามยอดคลิก</span>
          </div>

          <div className="leaderboard-list">
            {rankedFaculties.map((item, index) => {
              const percentage = maxClicks > 0 ? (item.clickCount / maxClicks) * 100 : 0;
              const isTop = index === 0 && item.clickCount > 0;
              
              return (
                <div key={item.id} className={`rank-item ${isTop ? 'top-rank' : ''}`}>
                  <div className="rank-item-header">
                    <div className="rank-name-group">
                      <span className="rank-number">#{index + 1}</span>
                      <span className="rank-name">{item.faculty}</span>
                    </div>
                    <span className="rank-clicks">{item.clickCount} คลิก</span>
                  </div>
                  <div className="rank-progress-container">
                    <div 
                      className="rank-progress-bar" 
                      style={{ width: `${Math.max(percentage, 2)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}