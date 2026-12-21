import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { environment } from "../../environments/environment";
import { MediaCreate, Media, MediaUpdate } from "../models/media-model";

@Injectable({ providedIn: 'root' })

export class MediaService {

    private apiUrl = `${environment.apiUrl}/medias`;

    public constructor(private http: HttpClient) {}

    public getAll(): Observable<Media[]> {
        return this.http.get<Media[]>(this.apiUrl);
    }

    public get(id: number): Observable<Media> {
        return this.http.get<Media>(`${this.apiUrl}/${id}`);
    }

    public create(media: MediaCreate, file: File): Observable<Media> {
        const formData = new FormData();
    
        const mediaBlob = new Blob([JSON.stringify(media)], { type: 'application/json' });
        formData.append('media', mediaBlob, 'media.json');

        formData.append('file', file, file.name);
        return this.http.post<Media>(this.apiUrl, formData);
    }

    public delete(id: number): Observable<Media> {
        return this.http.delete<Media>(`${this.apiUrl}/${id}`);
    }

    /**
     * Description et rattachement (concert ou répétition). Le type est exigé par la
     * validation du backend mais n'est pas modifié ; le fichier ne change pas.
     */
    public update(id: number, media: MediaUpdate): Observable<Media> {
        return this.http.put<Media>(`${this.apiUrl}/${id}`, media);
    }

}