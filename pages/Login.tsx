import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { User, UserRole, UserStatus } from '../types';
import Button from '../components/ui/Button';

const Login: React.FC = () => {
    const [isLoginView, setIsLoginView] = useState(true);
    const { state, dispatch } = useData();
    const navigate = useNavigate();

    // Login Form State
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    // Register Form State
    const [regName, setRegName] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regRole, setRegRole] = useState<UserRole>(UserRole.Tester);

    const [error, setError] = useState('');

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const user = state.users.find(u => u.email === loginEmail && u.password === loginPassword);
        if (user) {
            dispatch({ type: 'LOGIN', payload: user });
            navigate('/dashboard');
        } else {
            setError('Invalid email or password.');
        }
    };

    const handleRegister = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (state.users.some(u => u.email === regEmail)) {
            setError('An account with this email already exists.');
            return;
        }

        const newUser: User = {
            id: `USR-${Date.now()}`,
            name: regName,
            email: regEmail,
            password: regPassword, // In a real app, this would be hashed
            role: regRole,
            status: UserStatus.Active,
            createdAt: new Date().toISOString()
        };
        dispatch({ type: 'REGISTER_USER', payload: newUser });
        dispatch({ type: 'LOGIN', payload: newUser });
        navigate('/dashboard');
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-background">
            <div className="w-full max-w-md p-8 space-y-6 bg-surface rounded-lg shadow-md border border-gray-200">
                <h1 className="text-2xl font-bold text-center text-text-primary">QA Matrix</h1>
                
                <div className="flex border-b border-gray-200">
                    <button onClick={() => { setIsLoginView(true); setError(''); }} className={`w-1/2 py-2 text-sm font-medium ${isLoginView ? 'text-primary border-b-2 border-primary' : 'text-gray-500'}`}>
                        Sign In
                    </button>
                    <button onClick={() => { setIsLoginView(false); setError(''); }} className={`w-1/2 py-2 text-sm font-medium ${!isLoginView ? 'text-primary border-b-2 border-primary' : 'text-gray-500'}`}>
                        Create Account
                    </button>
                </div>
                
                {error && <p className="text-sm text-center text-red-500">{error}</p>}

                {isLoginView ? (
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="label">Email</label>
                            <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} required className="input-field" />
                        </div>
                        <div>
                            <label className="label">Password</label>
                            <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} required className="input-field" />
                        </div>
                        <Button type="submit" className="w-full">Sign In</Button>
                    </form>
                ) : (
                     <form onSubmit={handleRegister} className="space-y-4">
                        <div>
                            <label className="label">Full Name</label>
                            <input type="text" value={regName} onChange={e => setRegName(e.target.value)} required className="input-field" />
                        </div>
                        <div>
                            <label className="label">Email</label>
                            <input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} required className="input-field" />
                        </div>
                        <div>
                            <label className="label">Password</label>
                            <input type="password" value={regPassword} onChange={e => setRegPassword(e.target.value)} required className="input-field" />
                        </div>
                        <div>
                            <label className="label">Role / Designation</label>
                            <select value={regRole} onChange={e => setRegRole(e.target.value as UserRole)} className="input-field">
                                {Object.values(UserRole).map(role => (
                                    <option key={role} value={role}>{role}</option>
                                ))}
                            </select>
                        </div>
                        <Button type="submit" className="w-full">Create Account</Button>
                    </form>
                )}
            </div>
             <style>{`
                .label { display: block; text-sm font-medium text-text-primary mb-1; }
                .input-field { display: block; width: 100%; padding: 0.5rem 0.75rem; background-color: white; border: 1px solid #D1D5DB; border-radius: 0.375rem; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); outline: none; } .input-field:focus { box-shadow: 0 0 0 2px #3B82F6; border-color: #3B82F6; }`}</style>
        </div>
    );
};

export default Login;