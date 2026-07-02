import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Link, LinksService } from './links.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  private svc = inject(LinksService);

  urlInput = '';
  links = signal<Link[]>([]);
  shortLink = signal<Link | null>(null);
  error = signal<string | null>(null);
  loading = signal(false);

  ngOnInit() {
    this.loadLinks();
  }

  private loadLinks() {
    this.svc.getLinks().subscribe({
      next: (list) => this.links.set(list),
      error: () => {},
    });
  }

  private isHttpUrl(str: string): boolean {
    try {
      const { protocol } = new URL(str);
      return protocol === 'http:' || protocol === 'https:';
    } catch {
      return false;
    }
  }

  shorten() {
    this.error.set(null);
    this.shortLink.set(null);

    if (!this.isHttpUrl(this.urlInput)) {
      this.error.set('Please enter a valid http or https URL.');
      return;
    }

    this.loading.set(true);
    this.svc.createLink(this.urlInput).subscribe({
      next: (link) => {
        this.shortLink.set(link);
        this.urlInput = '';
        this.loading.set(false);
        this.loadLinks();
      },
      error: (err) => {
        this.error.set(err?.error?.error ?? 'Network error — is the backend running?');
        this.loading.set(false);
      },
    });
  }
}
