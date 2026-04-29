import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../service/auth-service';
import { UsdToKhrPipe } from '../pipes/usd-to-khr-pipe';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';

declare var Swal: any;

@Component({
  selector: 'app-download',
  imports: [CommonModule, UsdToKhrPipe],
  templateUrl: './download.html',
  styleUrl: './download.css',
})
export class Download implements OnInit {
  order: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const orderId = params['orderId'];
      if (orderId) {
        this.loadOrder(orderId);
      }
    });
  }

  private loadOrder(orderId: string): void {
    // Load order from local storage instead of API
    const order = this.authService.getOrderFromLocal(orderId);
    if (order) {
      this.order = order;
    } else {
      console.error('Order not found in local storage');
      // Handle error, maybe navigate back or show message
    }
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  downloadPDF(): void {
    const element = document.querySelector('.container.my-5') as HTMLElement;
    if (!element) {
      console.error('Container element not found');
      Swal.fire('Error', 'Failed to find invoice content', 'error');
      return;
    }

    // Add loading indicator
    Swal.fire({
      title: 'Generating PDF...',
      text: 'Please wait while we create your invoice',
      allowOutsideClick: false,
      showConfirmButton: false,
      willOpen: () => {
        Swal.showLoading();
      },
    });

    html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      width: element.scrollWidth,
      height: element.scrollHeight,
    })
      .then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');

        const imgWidth = 210; // A4 width in mm
        const pageHeight = 295; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;

        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        pdf.save(`invoice-${this.order._id}.pdf`);

        // Close loading indicator
        Swal.close();
        Swal.fire('Success', 'PDF downloaded successfully!', 'success');
      })
      .catch((error) => {
        console.error('Error generating PDF:', error);
        Swal.close();
        Swal.fire(
          'Error',
          'Failed to generate PDF. Please try again.',
          'error'
        );
      });
  }
}
