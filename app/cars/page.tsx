'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';

interface Car {
    id: string;
    car_make: string;
    car_model: string;
    car_model_year: number;
    car_vin: string;
    created_at?: string;
    updated_at?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003/api/v1';

export default function CarsPage() {
    const router = useRouter();
    const { token, isAuthenticated, isLoading: authLoading, isOwner, isAdmin, hasPermission } = useAuth();

    const [cars, setCars] = useState<Car[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [error, setError] = useState('');
    const [hasAccess, setHasAccess] = useState<boolean | null>(null);
    
    // Pagination states
    const [totalCount, setTotalCount] = useState(0);
    const [nextOffset, setNextOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const LIMIT = 10;
    const [successMessage, setSuccessMessage] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterMake, setFilterMake] = useState<string>('all');
    const [filterYear, setFilterYear] = useState<string>('all');
    const [showFilters, setShowFilters] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedCar, setSelectedCar] = useState<Car | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // New car data
    const [newCar, setNewCar] = useState({
        car_make: '',
        car_model: '',
        car_model_year: new Date().getFullYear(),
        car_vin: ''
    });

    // Check authentication only
    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [authLoading, isAuthenticated, router]);

    // Fetch cars
    const fetchCars = useCallback(async (offset: number = 0, append: boolean = false, search?: string, make?: string, year?: string) => {
        if (!token) return;

        if (append) {
            setIsLoadingMore(true);
        } else {
            setIsLoading(true);
        }
        setError('');

        try {
            // Build URL with parameters
            const params = new URLSearchParams();
            params.append('limit', LIMIT.toString());
            params.append('offset', offset.toString());
            if (search) params.append('search', search);
            if (make && make !== 'all') params.append('make', make);
            if (year && year !== 'all') params.append('year', year);

            const response = await fetch(`${API_BASE_URL}/cars?${params.toString()}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                const newCars = data.data || [];
                
                if (append) {
                    setCars(prev => [...prev, ...newCars]);
                } else {
                    setCars(newCars);
                }
                
                setTotalCount(data.count || 0);
                setNextOffset(data.nextOffset || 0);
                setHasMore(data.left > 0);
                setHasAccess(true);
            } else if (response.status === 401 || response.status === 403) {
                setHasAccess(false);
                return;
            } else {
                const data = await response.json();
                setError(data.message || 'Failed to fetch cars');
            }
        } catch {
            setError('Error connecting to server');
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [token, router]);

    // Load more
    const loadMore = () => {
        if (!isLoadingMore && hasMore) {
            fetchCars(nextOffset, true, searchTerm, filterMake, filterYear);
        }
    };

    // Search and filter
    const handleSearch = () => {
        setCars([]);
        fetchCars(0, false, searchTerm, filterMake, filterYear);
    };

    // When filter changes
    useEffect(() => {
        if (token && hasAccess !== false) {
            setCars([]);
            fetchCars(0, false, searchTerm, filterMake, filterYear);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterMake, filterYear]);

    // Initial load
    useEffect(() => {
        if (token) {
            fetchCars(0, false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // Get unique manufacturers list
    const uniqueMakes = [...new Set(cars.map(car => car.car_make))].sort();

    // Get unique years list
    const uniqueYears = [...new Set(cars.map(car => car.car_model_year))].sort((a, b) => b - a);

    // Add new car
    const handleAddCar = async () => {
        if (!newCar.car_make || !newCar.car_model || !newCar.car_vin || !token) {
            setError('All fields are required');
            return;
        }

        // Validate VIN number
        if (newCar.car_vin.length !== 17) {
            setError('VIN number must be 17 characters');
            return;
        }

        setIsSubmitting(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/cars`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ...newCar,
                    car_vin: newCar.car_vin.toUpperCase()
                })
            });

            if (response.ok) {
                setSuccessMessage('Car added successfully');
                setShowAddModal(false);
                setNewCar({
                    car_make: '',
                    car_model: '',
                    car_model_year: new Date().getFullYear(),
                    car_vin: ''
                });
                fetchCars();
                setTimeout(() => setSuccessMessage(''), 3000);
            } else {
                const data = await response.json();
                setError(data.message || 'Failed to add car');
            }
        } catch {
            setError('Error connecting to server');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Update car
    const handleUpdateCar = async () => {
        if (!selectedCar || !token) return;

        setIsSubmitting(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/cars/${selectedCar.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    car_make: selectedCar.car_make,
                    car_model: selectedCar.car_model,
                    car_model_year: selectedCar.car_model_year,
                    car_vin: selectedCar.car_vin.toUpperCase()
                })
            });

            if (response.ok) {
                setSuccessMessage('Car updated successfully');
                setShowEditModal(false);
                setSelectedCar(null);
                fetchCars();
                setTimeout(() => setSuccessMessage(''), 3000);
            } else {
                const data = await response.json();
                setError(data.message || 'Failed to update car');
            }
        } catch {
            setError('Error connecting to server');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete car
    const handleDeleteCar = async () => {
        if (!selectedCar || !token) return;

        setIsSubmitting(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/cars/${selectedCar.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                setSuccessMessage('Car deleted successfully');
                setShowDeleteModal(false);
                setSelectedCar(null);
                fetchCars();
                setTimeout(() => setSuccessMessage(''), 3000);
            } else {
                const data = await response.json();
                setError(data.message || 'Failed to delete car');
            }
        } catch {
            setError('Error connecting to server');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Format date
    const formatDate = (dateString?: string) => {
        if (!dateString) return 'Not specified';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // Check add permission
    const canCreate = isOwner || (isAdmin && hasPermission('create_cars'));
    const canUpdate = isOwner || (isAdmin && hasPermission('update_cars'));
    const canDelete = isOwner || (isAdmin && hasPermission('delete_cars'));

    if (authLoading || (hasAccess === null && isLoading)) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    // عرض رسالة عدم الصلاحية إذا لم يكن المستخدم مشتركاً
    if (hasAccess === false) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 px-4">
                <div className="bg-gray-800/50 backdrop-blur-lg rounded-xl p-8 border border-gray-700 max-w-md w-full text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-yellow-500/20 flex items-center justify-center">
                        <svg className="w-10 h-10 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-3">Access Restricted</h1>
                    <p className="text-gray-400 mb-6">
                        You don&apos;t have access to this page. To view and manage cars, you need an active subscription.
                    </p>
                    <div className="flex flex-col gap-3">
                        <Link
                            href="/plans"
                            className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-lg transition-all transform hover:scale-105 flex items-center justify-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                            </svg>
                            View Subscription Plans
                        </Link>
                        <Link
                            href="/account"
                            className="w-full px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors"
                        >
                            Back to Account
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 px-4 py-8">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <Link href="/account" className="text-gray-400 hover:text-white transition-colors text-sm">
                            ← Back to Account
                        </Link>
                        <h1 className="text-3xl font-bold text-white mt-2">Car Management</h1>
                        <p className="text-gray-400 mt-1">View and manage all registered cars</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-left">
                            <span className="text-sm text-gray-400">Total Cars</span>
                            <p className="text-2xl font-bold text-white">{totalCount}</p>
                        </div>
                        {canCreate && (
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Add Car
                            </button>
                        )}
                    </div>
                </div>

                {/* Success Message */}
                {successMessage && (
                    <div className="mb-6 p-4 bg-green-500/20 border border-green-500/50 rounded-lg text-green-400 text-center">
                        {successMessage}
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-center">
                        {error}
                    </div>
                )}

                {/* Search & Filter Bar */}
                <div className="bg-gray-800/50 backdrop-blur-lg rounded-xl p-4 mb-6 border border-gray-700">
                    <div className="flex flex-col md:flex-row gap-4">
                        {/* Search Input */}
                        <div className="flex-1 flex gap-2">
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by make, model, or VIN..."
                                className="flex-1 px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                dir="ltr"
                            />
                            <button
                                onClick={handleSearch}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                Search
                            </button>
                        </div>

                        {/* Filter Button */}
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${showFilters ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                }`}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                            </svg>
                            Filter
                        </button>
                    </div>

                    {/* Filter Options */}
                    {showFilters && (
                        <div className="mt-4 pt-4 border-t border-gray-700">
                            <div className="flex flex-wrap gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">Manufacturer</label>
                                    <select
                                        value={filterMake}
                                        onChange={(e) => setFilterMake(e.target.value)}
                                        className="px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="all">All</option>
                                        {uniqueMakes.map(make => (
                                            <option key={make} value={make}>{make}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">Year</label>
                                    <select
                                        value={filterYear}
                                        onChange={(e) => setFilterYear(e.target.value)}
                                        className="px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="all">All</option>
                                        {uniqueYears.map(year => (
                                            <option key={year} value={year.toString()}>{year}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Cars List */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                ) : cars.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                        <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                        <p className="text-lg">No cars found</p>
                        {searchTerm && <p className="text-sm mt-2">Try searching with different keywords</p>}
                        {canCreate && (
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="mt-4 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                            >
                                Add New Car
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="bg-gray-800/50 backdrop-blur-lg rounded-xl border border-gray-700 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-700/50">
                                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Car</th>
                                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Model</th>
                                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Year</th>
                                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">VIN</th>
                                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Date Added</th>
                                        {(canUpdate || canDelete) && (
                                            <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Actions</th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700">
                                    {cars.map((car) => (
                                        <tr key={car.id} className="hover:bg-gray-700/30 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                                                        {car.car_make?.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="text-white font-medium">{car.car_make}</p>
                                                        <p className="text-gray-400 text-xs font-mono" dir="ltr">{car.id.slice(0, 8)}...</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-gray-300">{car.car_model}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-full bg-blue-500/20 text-blue-400">
                                                    {car.car_model_year}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-gray-300 font-mono text-sm" dir="ltr">{car.car_vin}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-gray-400 text-sm">{formatDate(car.created_at)}</span>
                                            </td>
                                            {(canUpdate || canDelete) && (
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        {canUpdate && (
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedCar(car);
                                                                    setShowEditModal(true);
                                                                }}
                                                                className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors"
                                                                title="Edit"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedCar(car);
                                                                    setShowDeleteModal(true);
                                                                }}
                                                                className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                                                                title="Delete"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Results Count & Load More */}
                        <div className="px-6 py-4 bg-gray-700/30 border-t border-gray-700 flex items-center justify-between">
                            <p className="text-sm text-gray-400">
                                Showing {cars.length} of {totalCount} cars
                            </p>
                            {hasMore && (
                                <button
                                    onClick={loadMore}
                                    disabled={isLoadingMore}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors flex items-center gap-2"
                                >
                                    {isLoadingMore ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                                            Loading...
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                            Load More
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Add Car Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
                        <h2 className="text-xl font-bold text-white mb-4">Add New Car</h2>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Manufacturer *</label>
                                <input
                                    type="text"
                                    value={newCar.car_make}
                                    onChange={(e) => setNewCar({ ...newCar, car_make: e.target.value })}
                                    placeholder="e.g. BMW, Toyota"
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Model *</label>
                                <input
                                    type="text"
                                    value={newCar.car_model}
                                    onChange={(e) => setNewCar({ ...newCar, car_model: e.target.value })}
                                    placeholder="e.g. 325, Camry"
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Year *</label>
                                <input
                                    type="number"
                                    value={newCar.car_model_year}
                                    onChange={(e) => setNewCar({ ...newCar, car_model_year: parseInt(e.target.value) || new Date().getFullYear() })}
                                    min="1900"
                                    max="2100"
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">VIN * (17 characters)</label>
                                <input
                                    type="text"
                                    value={newCar.car_vin}
                                    onChange={(e) => setNewCar({ ...newCar, car_vin: e.target.value.toUpperCase().slice(0, 17) })}
                                    placeholder="e.g. SALWR2TF1FA783630"
                                    maxLength={17}
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                                    dir="ltr"
                                />
                                <p className="text-xs text-gray-500 mt-1">{newCar.car_vin.length}/17 characters</p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleAddCar}
                                disabled={isSubmitting}
                                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                            >
                                {isSubmitting ? 'Adding...' : 'Add'}
                            </button>
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setNewCar({
                                        car_make: '',
                                        car_model: '',
                                        car_model_year: new Date().getFullYear(),
                                        car_vin: ''
                                    });
                                    setError('');
                                }}
                                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Car Modal */}
            {showEditModal && selectedCar && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
                        <h2 className="text-xl font-bold text-white mb-4">Edit Car</h2>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Manufacturer *</label>
                                <input
                                    type="text"
                                    value={selectedCar.car_make}
                                    onChange={(e) => setSelectedCar({ ...selectedCar, car_make: e.target.value })}
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Model *</label>
                                <input
                                    type="text"
                                    value={selectedCar.car_model}
                                    onChange={(e) => setSelectedCar({ ...selectedCar, car_model: e.target.value })}
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Year *</label>
                                <input
                                    type="number"
                                    value={selectedCar.car_model_year}
                                    onChange={(e) => setSelectedCar({ ...selectedCar, car_model_year: parseInt(e.target.value) || new Date().getFullYear() })}
                                    min="1900"
                                    max="2100"
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">VIN * (17 characters)</label>
                                <input
                                    type="text"
                                    value={selectedCar.car_vin}
                                    onChange={(e) => setSelectedCar({ ...selectedCar, car_vin: e.target.value.toUpperCase().slice(0, 17) })}
                                    maxLength={17}
                                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                                    dir="ltr"
                                />
                                <p className="text-xs text-gray-500 mt-1">{selectedCar.car_vin.length}/17 characters</p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleUpdateCar}
                                disabled={isSubmitting}
                                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                            >
                                {isSubmitting ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                                onClick={() => {
                                    setShowEditModal(false);
                                    setSelectedCar(null);
                                    setError('');
                                }}
                                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && selectedCar && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
                        <div className="text-center">
                            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
                                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </div>
                            <h2 className="text-xl font-bold text-white mb-2">Confirm Delete</h2>
                            <p className="text-gray-400 mb-4">
                                Are you sure you want to delete <span className="text-white font-medium">{selectedCar.car_make} {selectedCar.car_model}</span>?
                            </p>
                            <p className="text-sm text-gray-500 mb-6">VIN: {selectedCar.car_vin}</p>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={handleDeleteCar}
                                disabled={isSubmitting}
                                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                            >
                                {isSubmitting ? 'Deleting...' : 'Yes, Delete'}
                            </button>
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setSelectedCar(null);
                                }}
                                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
