import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class WebsocketService {
    private socket: Socket | undefined;
    private readonly URL = 'https://hiring-dev.internal.kloudspot.com'; // Base URL is typically used for socket handshake

    constructor(@Inject(PLATFORM_ID) private platformId: Object) {
        if (isPlatformBrowser(this.platformId)) {
            const token = localStorage.getItem('kloudspot_token'); // Retrieve auth token

            this.socket = io(this.URL, {
                transports: ['websocket'],
                autoConnect: true,
                path: '/socket.io',
                auth: {
                    token: token // Pass token for authentication
                }
            });

            this.socket.on('connect', () => {
                console.log('Socket Connected:', this.socket?.id);
            });

            this.socket.on('disconnect', () => {
                console.log('Socket Disconnected');
            });

            this.socket.on('connect_error', (err) => {
                console.error('Socket Connection Error', err);
            });
        }
    }

    // Generic listen method
    listen<T>(eventName: string): Observable<T> {
        return new Observable((subscriber) => {
            if (!this.socket) {
                subscriber.error('Socket not initialized (Settings: SSR?)');
                return;
            }

            this.socket.on(eventName, (data: T) => {
                subscriber.next(data);
            });

            return () => {
                this.socket?.off(eventName);
            };
        });
    }

    // Method to manually connect if autoConnect is false
    connect() {
        this.socket?.connect();
    }

    // Method to disconnect
    disconnect() {
        this.socket?.disconnect();
    }
}
