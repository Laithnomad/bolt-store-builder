import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, TrendingUp, Wallet, DollarSign } from 'lucide-react';

interface Balance {
  available_balance: number;
  pending_balance: number;
  total_withdrawn: number;
}

interface Withdrawal {
  id: string;
  amount: number;
  status: string;
  requested_at: string;
  processed_at: string | null;
}

export const SellerDashboard: React.FC = () => {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [balance, setBalance] = useState<Balance | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [stats, setStats] = useState({ totalSales: 0, totalOrders: 0, avgOrderValue: 0 });

  useEffect(() => {
    fetchData();
  }, [storeId]);

  const fetchData = async () => {
    if (!storeId || !user) return;

    try {
      const { data: balanceData, error: balanceError } = await supabase
        .from('seller_balance')
        .select('*')
        .eq('store_id', storeId)
        .single();

      if (balanceError && balanceError.code !== 'PGRST116') throw balanceError;
      setBalance(balanceData || { available_balance: 0, pending_balance: 0, total_withdrawn: 0 });

      const { data: withdrawalData, error: withdrawalError } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('store_id', storeId)
        .order('requested_at', { ascending: false });

      if (withdrawalError && withdrawalError.code !== 'PGRST116') throw withdrawalError;
      setWithdrawals(withdrawalData || []);

      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('total_amount')
        .eq('store_id', storeId)
        .eq('payment_status', 'paid');

      if (orderError && orderError.code !== 'PGRST116') throw orderError;

      const totalSales = orderData?.reduce((sum, order) => sum + order.total_amount, 0) || 0;
      const totalOrders = orderData?.length || 0;
      const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

      setStats({ totalSales, totalOrders, avgOrderValue });
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !balance || !withdrawalAmount) return;

    const amount = parseFloat(withdrawalAmount);
    if (amount > balance.available_balance) {
      alert('Insufficient balance');
      return;
    }

    setWithdrawing(true);
    try {
      const { data, error } = await supabase
        .from('withdrawals')
        .insert([
          {
            store_id: storeId,
            amount,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      const { error: updateError } = await supabase
        .from('seller_balance')
        .update({
          available_balance: balance.available_balance - amount,
          pending_balance: balance.pending_balance + amount,
        })
        .eq('store_id', storeId);

      if (updateError) throw updateError;

      setWithdrawals([data, ...withdrawals]);
      setBalance({
        ...balance,
        available_balance: balance.available_balance - amount,
        pending_balance: balance.pending_balance + amount,
      });
      setWithdrawalAmount('');
      alert('Withdrawal requested successfully');
    } catch (err) {
      console.error('Error requesting withdrawal:', err);
      alert('Failed to request withdrawal');
    } finally {
      setWithdrawing(false);
    }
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
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Seller Dashboard</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <DollarSign size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Available Balance</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${(balance?.available_balance || 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-lg">
                <Wallet size={24} className="text-yellow-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Pending Balance</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${(balance?.pending_balance || 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Total Sales</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${stats.totalSales.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-lg">
                <DollarSign size={24} className="text-purple-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Total Withdrawn</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${(balance?.total_withdrawn || 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            <div className="bg-white rounded-lg shadow p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Withdrawal History</h2>
              {withdrawals.length === 0 ? (
                <p className="text-gray-600">No withdrawals yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left text-sm font-semibold text-gray-900 py-3">
                          Amount
                        </th>
                        <th className="text-left text-sm font-semibold text-gray-900 py-3">
                          Status
                        </th>
                        <th className="text-left text-sm font-semibold text-gray-900 py-3">
                          Requested
                        </th>
                        <th className="text-left text-sm font-semibold text-gray-900 py-3">
                          Processed
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {withdrawals.map((withdrawal) => (
                        <tr key={withdrawal.id} className="border-b border-gray-200">
                          <td className="py-3 text-sm font-semibold text-gray-900">
                            ${withdrawal.amount.toFixed(2)}
                          </td>
                          <td className="py-3 text-sm">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium ${
                                withdrawal.status === 'completed'
                                  ? 'bg-green-100 text-green-800'
                                  : withdrawal.status === 'pending'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {withdrawal.status}
                            </span>
                          </td>
                          <td className="py-3 text-sm text-gray-600">
                            {new Date(withdrawal.requested_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 text-sm text-gray-600">
                            {withdrawal.processed_at
                              ? new Date(withdrawal.processed_at).toLocaleDateString()
                              : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="bg-white rounded-lg shadow p-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Request Withdrawal</h2>
              <form onSubmit={handleWithdrawal} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Withdrawal Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={withdrawalAmount}
                    onChange={(e) => setWithdrawalAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    max={balance?.available_balance || 0}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Available: ${(balance?.available_balance || 0).toFixed(2)}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={withdrawing || !balance || balance.available_balance === 0}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition disabled:opacity-50"
                >
                  {withdrawing ? 'Processing...' : 'Request Withdrawal'}
                </button>
              </form>
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-xs text-gray-600">
                  <strong>Note:</strong> Withdrawals are processed to your connected Stripe account. No fees are charged.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
