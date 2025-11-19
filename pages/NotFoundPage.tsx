
import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <h1 className="text-6xl font-bold text-sky-600">404</h1>
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mt-4">Page Not Found</h2>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
                Sorry, the page you are looking for does not exist.
            </p>
            <Link 
                to="/dashboard" 
                className="mt-6 px-6 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 transition-colors"
            >
                Go to Dashboard
            </Link>
        </div>
    );
};

export default NotFoundPage;
