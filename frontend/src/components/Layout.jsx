import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
    const { user, logout } = useAuth();

    return (
        <div className="app-layout">
            <aside className="sidebar">
                <div className="sidebar-logo">⚡ Job Scheduler</div>

                <nav className="sidebar-nav">
                    <NavLink
                        to="/dashboard"
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        📊 Dashboard
                    </NavLink>
                    <NavLink
                        to="/jobs"
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        📋 Jobs
                    </NavLink>
                    <NavLink
                        to="/jobs/new"
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        ➕ Create Job
                    </NavLink>
                </nav>

                <div
                    style={{
                        marginTop: 'auto',
                        paddingTop: 'var(--spacing-lg)',
                        borderTop: '1px solid var(--bg-tertiary)',
                    }}
                >
                    <div
                        style={{
                            marginBottom: 'var(--spacing-sm)',
                            color: 'var(--text-secondary)',
                            fontSize: '0.875rem',
                        }}
                    >
                        {user?.email}
                    </div>
                    <button
                        onClick={logout}
                        className="btn btn-secondary"
                        style={{ width: '100%' }}
                    >
                        Logout
                    </button>
                </div>
            </aside>

            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}
