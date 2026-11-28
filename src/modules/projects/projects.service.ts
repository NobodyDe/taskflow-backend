import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(private readonly projectsRepository: ProjectsRepository) {}

  create(createProjectDto: CreateProjectDto) {
    return 'This action adds a new project';
  }

  findAllByUser(userId: string) {
    return this.projectsRepository.findAllByUser(userId);
  }

  async update(projectId: string, dto: UpdateProjectDto) {
    const { projectId: _id, ...updateData } = dto;

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException('Nenhum campo para atualizar');
    }

    const updatedProject = await this.projectsRepository.update(
      projectId,
      updateData,
    );

    if (!updatedProject) {
      throw new NotFoundException('Projeto não encontrado');
    }

    return updatedProject;
  }

  /** O usuário tem acesso se for dono ou membro do projeto. */
  async hasAccess(projectId: string, userId: string): Promise<boolean> {
    if (await this.projectsRepository.isOwner(projectId, userId)) return true;
    return this.projectsRepository.isMember(projectId, userId);
  }

  remove(id: number) {
    return `This action removes a #${id} project`;
  }
}
