import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { EnrollRequest, enrollRequestSchema } from '@upskill/contracts';
import type { AvailableCourse, StudentCourse } from '@upskill/contracts';
import { StudentInCenterGuard } from '../common/guards/student-in-center.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CoursesService } from './courses.service';

@UseGuards(StudentInCenterGuard)
@Controller('students/:studentId')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get('courses')
  enrolled(@Param('studentId') studentId: string): Promise<StudentCourse[]> {
    return this.courses.enrolled(studentId);
  }

  @Get('courses/available')
  available(@Param('studentId') studentId: string): Promise<AvailableCourse[]> {
    return this.courses.available(studentId);
  }

  @Post('enrollments')
  @HttpCode(201)
  enroll(
    @Param('studentId') studentId: string,
    @Body(new ZodValidationPipe(enrollRequestSchema)) body: EnrollRequest,
  ): Promise<StudentCourse> {
    return this.courses.enroll(studentId, body.courseId);
  }
}
