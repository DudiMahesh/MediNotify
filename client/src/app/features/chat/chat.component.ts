import { Component, inject, OnInit, signal, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AiService, ChatMessage } from '../../core/services/ai.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss']
})
export class ChatComponent implements OnInit, AfterViewChecked {
  private aiService = inject(AiService);
  protected auth = inject(AuthService);
  
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  messages = signal<ChatMessage[]>([]);
  newMessage = signal('');
  loading = signal(false);
  initialLoad = signal(true);

  ngOnInit() {
    this.aiService.getHistory().subscribe({
      next: (history) => {
        this.messages.set(history);
        this.initialLoad.set(false);
        this.scrollToBottom();
      },
      error: () => this.initialLoad.set(false)
    });
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch(err) { }
  }

  sendMessage() {
    if (!this.newMessage().trim() || this.loading()) return;
    
    const content = this.newMessage().trim();
    this.newMessage.set('');
    
    // Optimistic UI update
    const optimisticMsg: ChatMessage = {
      id: Date.now().toString(),
      userId: this.auth.user()?.id || '',
      role: 'USER',
      message: content,
      createdAt: new Date().toISOString()
    };
    
    this.messages.update(msgs => [...msgs, optimisticMsg]);
    this.loading.set(true);

    this.aiService.sendMessage(content).subscribe({
      next: (aiMsg) => {
        this.messages.update(msgs => [...msgs, aiMsg]);
        this.loading.set(false);
      },
      error: () => {
        // Handle error (maybe remove optimistic message)
        this.loading.set(false);
      }
    });
  }
}
