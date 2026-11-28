import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateAuthDto } from './dto/create-auth.dto';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/loginDto.dto';
import { JwtService } from '@nestjs/jwt';

type AuthPayload = {
  sub: string;
  email: string;
};

type AuthTokens = {
  access_token: string;
  refresh_token: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async createAccount(dto: CreateAuthDto): Promise<AuthTokens> {
    if (await this.usersService.emailExists(dto.email)) {
      throw new ConflictException('E-mail já está em uso');
    }

    const password_hash = await bcrypt.hash(dto.password, 10);

    const createdUser = await this.usersService.createUser({
      first_name: dto.first_name,
      last_name: dto.last_name,
      position: dto.position,
      color_hex: dto.color_hex,
      email: dto.email,
      password_hash,
    });

    const payload = { sub: createdUser.id, email: createdUser.email };

    return this.generateTokens(payload);
  }

  async checkEmail(email: string) {
    return { userEmailExist: await this.usersService.emailExists(email) };
  }

  async singIn(
    dto: LoginDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const foundedUser = await this.usersService.findByEmail(dto.email);

    if (!foundedUser) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      foundedUser.password_hash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    /* eslint-disable @typescript-eslint/no-unused-vars */
    const { password_hash, created_at, updated_at, id, ...userDetais } =
      foundedUser;

    const payload = { sub: foundedUser.id, ...userDetais };

    // const access_token = this.jwtService.sign(payload, {
    //   expiresIn: '15m',
    // });

    // const refresh_token = this.jwtService.sign(payload, {
    //   secret: process.env.JWT_REFRESH_SECRET,
    //   expiresIn: '7d',
    // });

    return this.generateTokens(payload);
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify<AuthPayload>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });

      // findById lança NotFound se não existir; o catch abaixo converte em 401.
      const foundedUser = await this.usersService.findById(payload.sub);

      const { created_at, updated_at, id, ...userDetais } = foundedUser;

      const newPayload = { sub: foundedUser.id, ...userDetais };

      return this.generateTokens(newPayload);
    } catch {
      throw new UnauthorizedException(
        'token de atualização inválido ou expirado',
      );
    }
  }

  private generateTokens(payload: AuthPayload): AuthTokens {
    return {
      access_token: this.jwtService.sign(payload, {
        expiresIn: '15m',
      }),
      refresh_token: this.jwtService.sign(payload, {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: '7d',
      }),
    };
  }

  remove(id: number) {
    return `This action removes a #${id} auth`;
  }
}
