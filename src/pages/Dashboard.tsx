import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Plus, Settings, Package, ShoppingCart, TrendingUp, LogOut } from 'lucide-react';

interface Store {
  id: string;
  name: string;
  slug: string;
  subdomain: string;
  custom_domain: string | null;
  created_at: string;
}

export const Dashboard: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateStore, setShowCreateStore] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchStores();
  }, [user]);

  const fetchStores = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('owner_id', user.id);
      if (error) throw error;
      setStores(data || []);
    } catch (err) {
      console.error('Error fetching stores:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setCreating(true);
    try {
      const subdomain = storeSlug.toLowerCase().replace(/\s+/g, '-');

      const { data, error } = await supabase
        .from('stores')
        .insert([
          {
            owner_id: user.id,
            name: storeName,
            slug: storeSlug.toLowerCase().replace(/\s+/g, '-'),
            subdomain: subdomain,
            description: '',
            theme_color: '#000000',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      const { error: balanceError } = await supabase
        .from('seller_balance')
        .insert([
          {
            store_id: data.id,
            available_balance: 0,
            pending_balance: 0,
            total_withdrawn: 0,
          },
        ]);

      if (balanceError) throw balanceError;

      setStores([...stores, data]);
      setStoreName('');
      setStoreSlug('');
      setShowCreateStore(false);
    } catch (err) {
      console.error('Error creating store:', err);
      alert('Failed to create store');
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold text-gray-900">Store Manager</h1>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Your Stores</h2>
            <p className="text-gray-600 mt-1">Manage and grow your online business</p>
          </div>
          <button
            onClick={() => setShowCreateStore(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold transition"
          >
            <Plus size={20} />
            Create Store
          </button>
        </div>

        {showCreateStore && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8 border border-gray-200">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Create New Store</h3>
            <form onSubmit={handleCreateStore} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Store Name
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="My Awesome Store"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Store URL Slug
                </label>
                <input
                  type="text"
                  value={storeSlug}
                  onChange={(e) => setStoreSlug(e.target.value)}
                  placeholder="my-awesome-store"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Store'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateStore(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 py-2 rounded-lg font-semibold transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {stores.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
            <ShoppingCart size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 text-lg mb-4">No stores yet</p>
            <p className="text-gray-500 mb-6">Create your first store to start selling</p>
            <button
              onClick={() => setShowCreateStore(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold inline-flex items-center gap-2"
            >
              <Plus size={20} />
              Create First Store
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stores.map((store) => (
              <div
                key={store.id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition border border-gray-200 overflow-hidden"
              >
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{store.name}</h3>
                  <p className="text-gray-600 text-sm mb-4">
                    {store.subdomain}.yourplatform.com
                  </p>
                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 text-gray-600 text-sm">
                      <Package size={16} />
                      <span>Manage products</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 text-sm">
                      <ShoppingCart size={16} />
                      <span>View orders</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 text-sm">
                      <TrendingUp size={16} />
                      <span>Track sales</span>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => navigate(`/store/${store.id}/products`)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold text-sm transition"
                    >
                      Manage
                    </button>
                    <button
                      onClick={() => navigate(`/store/${store.id}/settings`)}
                      className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 py-2 rounded-lg font-semibold text-sm transition"
                    >
                      <Settings size={18} className="mx-auto" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
