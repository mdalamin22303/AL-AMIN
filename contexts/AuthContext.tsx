
import { createContext, useContext } from 'react';
import type { User, Section } from '../types';

interface AuthContextType {
    user: User | null;
    sections: Section[];
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
    user: null,
    sections: [],
    login: async () => false,
    logout: () => {},
});

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
