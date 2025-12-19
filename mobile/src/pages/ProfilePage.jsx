import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, User, Mail, Settings } from 'lucide-react';

export default function ProfilePage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        if (confirm('Are you sure you want to log out?')) {
            await logout();
            navigate('/login');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white p-6 shadow-sm border-b border-gray-100">
                <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
                <p className="text-sm text-gray-500">Manage your account</p>
            </div>

            {/* Profile Card */}
            <div className="p-6 space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-4 mb-6">
                        <img 
                            src={user?.profile_pic || `https://ui-avatars.com/api/?name=${user?.username || 'User'}`} 
                            alt="Profile"
                            className="w-16 h-16 rounded-full border-4 border-blue-100"
                        />
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">{user?.username || 'User'}</h2>
                            <p className="text-sm text-gray-500 flex items-center gap-1">
                                <Mail size={14} />
                                {user?.email}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Settings */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <button className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 border-b border-gray-100 transition">
                        <Settings size={20} className="text-gray-600" />
                        <span className="font-bold text-gray-700">Settings</span>
                    </button>
                    <button className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 transition">
                        <User size={20} className="text-gray-600" />
                        <span className="font-bold text-gray-700">Edit Profile</span>
                    </button>
                </div>

                {/* Logout */}
                <button 
                    onClick={handleLogout}
                    className="w-full bg-red-50 text-red-600 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-red-100 transition border border-red-200"
                >
                    <LogOut size={20} />
                    Logout
                </button>

                {/* Debug Info */}
                <div className="bg-gray-100 p-4 rounded-lg text-xs text-gray-600 font-mono">
                    <p className="mb-2 font-bold">Debug Info:</p>
                    <p>User ID: {user?.id}</p>
                    <p>Email: {user?.email}</p>
                    <p>Auth: {user ? 'Authenticated' : 'Not Authenticated'}</p>
                </div>
            </div>
        </div>
    );
}
